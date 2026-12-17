# Secure the Customer Data Directory

This guide covers the certificates, the endpoints {{ product_name }} calls, the secrets and the hardening of a Customer Data Directory (CDD) deployment. To install and connect CDD, see the [deployment guide]({{base_path}}/deploy/customer-data-directory/deployment-guide/).

## Certificates

CDD serves HTTPS and calls {{ product_name }} over HTTPS. CDD needs a certificate for the names that clients use to reach it, {{ product_name }} has to trust that certificate, and CDD has to trust the certificate of {{ product_name }}.

The TLS material is in `<CDD_HOME>/repository/resources/security/`:

| File | Holds |
| --- | --- |
| `server.crt`, `server.key` | The certificate CDD presents, and its private key, in PEM. |
| `trust_store.pem` | The certificates, or CA certificates, that CDD trusts for its outbound TLS connections: to {{ product_name }} and to the message broker. CDD trusts the CA certificates of the operating system as well. |
| `client_trust_store.pem` | The client certificates the sync port accepts, when it [requires one](#require-a-client-certificate-on-the-sync-port). Never the CA certificates of the operating system. |

!!! warning "Replace the default key pair"
    A pack carries the default key pair of WSO2 Identity Server 7.3.0 as its `server.crt` and `server.key`, and trusts that certificate.{% if is_version == "7.3.0" %} A default {{ product_name }} trusts the same certificate, so the two servers work together on one host with no setup.{% endif %} The certificate covers `localhost` only, and its private key ships with every WSO2 Identity Server 7.3.0 download: anyone can present it. Replace the key pair before the deployment carries real traffic. While CDD uses the default, `cdd start` prints a warning on standard error at start.

### Replace the CDD certificate

1. Get a certificate, with its private key, in PEM, for every name that clients use to reach CDD: the hosts in `server_url` and `sync_url` of {{ product_name }}. A name that browsers reach needs a certificate that browsers trust.
2. Put the files in `<CDD_HOME>/repository/resources/security/` as `server.crt` and `server.key`, readable only by the CDD user.
3. Optionally, give the sync port a key pair of its own for its internal name, with `sync.server_cert` and `sync.server_key` in `deployment.yaml`. Without them, the sync port presents `server.crt`.
4. Restart CDD.

### Trust CDD in {{ product_name }}

Import the CDD certificate, or the CA that issued it, into the client trust store of {{ product_name }}, and restart {{ product_name }}.

```bash
keytool -importcert -noprompt -alias cdd \
  -file <CDD_HOME>/repository/resources/security/server.crt \
  -keystore <IS_HOME>/repository/resources/security/client-truststore.{{content.default_keystore_ext}} \
  -storetype {{content.default_keystore_type}} -storepass <truststore-password>
```

When you replace the certificate later, delete the old entry first: `keytool` refuses an alias that already exists. Run `keytool -delete -alias cdd` with the same `-keystore`, `-storetype` and `-storepass` options.

If the sync port has a key pair of its own, import its certificate under a different alias, `cdd-sync`. Delete that alias in the same way before you replace it:

```bash
keytool -importcert -noprompt -alias cdd-sync \
  -file <CDD_HOME>/repository/resources/security/<sync-certificate>.crt \
  -keystore <IS_HOME>/repository/resources/security/client-truststore.{{content.default_keystore_ext}} \
  -storetype {{content.default_keystore_type}} -storepass <truststore-password>
```

### Trust {{ product_name }} in CDD

Put the certificate of {{ product_name }}, or its CA, in `trust_store.pem`, and restart CDD. Replace the content of the file rather than adding to it: the file of the pack trusts the default certificate, whose private key is public. For example, from a running server:

```bash
openssl s_client -connect is.example.com:9443 -servername is.example.com </dev/null 2>/dev/null \
  | openssl x509 > is.pem \
  && openssl x509 -in is.pem -noout -subject -issuer -enddate \
  && mv is.pem <CDD_HOME>/repository/resources/security/trust_store.pem
```

The command writes to a temporary file first, so a failed fetch leaves `trust_store.pem` unchanged. Check that the subject and issuer it prints match the certificate you expect. If a private CA issued the certificate of the message broker, add that CA to the same file.

CDD doesn't start when `trust_store.pem` holds no certificate. When a public CA issued the certificates of both {{ product_name }} and the broker, CDD needs no entry, since it trusts the CA certificates of the operating system. Then set `tls.trust_store` to `""` in `deployment.yaml` instead, so that CDD reads no trust store file.

## Protect the sync endpoints

{{ product_name }} sends CDD its users, profile schema, organizations, per-organization credentials and configuration on the sync endpoints, under `/t/<organization>/cds/api/v1/`:

| Method | Path |
| --- | --- |
| `POST` | `profiles/sync` |
| `POST` | `profile-schema/sync` |
| `POST` | `organizations/event-sync` |
| `POST` | `service-credentials/sync` |
| `POST` | `config/sync` |

When `sync.addr` names an address other than `addr`, as in the pack, CDD serves these endpoints on the sync port and nowhere else. They authenticate {{ product_name }} with the sync credential over Basic authentication, and CDD accepts that credential on the sync port only. Without `sync.addr`, or with `sync.addr` the same as `addr`, CDD serves these endpoints on the public port and accepts the sync credential there. Protect the sync endpoints as follows:

1. **Keep the sync port private.** Bind `sync.addr` to a private interface, and never route it through the load balancer or ingress that applications and browsers use. Point `sync_url` in the `[customer_data_service]` block of {{ product_name }} at that private address. Allow only {{ product_name }} to connect to the sync port, with a firewall rule or a network policy.

2. **Use a generated sync password.** Set the same long random value, for example from `openssl rand -base64 32`, as `admin_password` in the `[customer_data_service]` block of {{ product_name }} and as `AUTH_SERVER_ADMIN_PASSWORD` in CDD. To rotate the password, change it on both servers and restart both.

3. **Require a client certificate**, so that a leaked password alone isn't enough to call the sync endpoints. See the next section. Do this in production.

## Require a client certificate on the sync port

With `sync.require_client_cert`, the sync port refuses, in the TLS handshake, every connection without a client certificate that `sync.client_trust_store` verifies. {{ product_name }} and CDD then authenticate each other with certificates: mutual TLS. The public port never asks for a client certificate, so the APIs that browsers and applications call keep working. The setting is off in the pack.

A client certificate needs the extended key usage `clientAuth`, or no extended key usage. Public certificate authorities now issue certificates for TLS server authentication only, and CDD ends the handshake when a client presents one. Give {{ product_name }} a key pair of its own for CDD, from a CA of your own or self-signed, rather than its server certificate.

1. Create a key pair for {{ product_name }} with the extended key usage `clientAuth`, in a keystore in `<IS_HOME>/repository/resources/security/`. For example, a self-signed one:

    ```bash
    keytool -genkeypair -alias cdd-client -keyalg RSA -keysize 2048 -validity 825 \
      -dname "CN=is-cdd-client" -ext EKU=clientAuth -ext KU=digitalSignature \
      -keystore <IS_HOME>/repository/resources/security/cdd-client.p12 \
      -storetype PKCS12 -storepass <keystore-password>
    ```

2. Add the following to `<IS_HOME>/repository/conf/deployment.toml` and restart {{ product_name }}.

    ```toml
    [customer_data_service.client_certificate]
    file_name = "cdd-client.p12"
    type = "PKCS12"
    password = "$env{CDD_CLIENT_KEYSTORE_PASSWORD}"
    alias = "cdd-client"
    ```

    | Property | Description |
    | --- | --- |
    | `file_name` | The keystore, in `<IS_HOME>/repository/resources/security/`. |
    | `type` | The keystore type. `PKCS12` by default. |
    | `password` | The keystore password. |
    | `alias` | The alias of the key pair. |
    | `key_password` | The password of the key. The keystore password by default. |

    Set `CDD_CLIENT_KEYSTORE_PASSWORD` to the keystore password from step 1 in the environment of {{ product_name }}, on every node. Keep the password out of the file. See [Set passwords using environment variables]({{base_path}}/deploy/security/set-passwords-using-environment-variables-or-system-properties/) and [Encrypt passwords with Cipher Tool]({{base_path}}/deploy/security/encrypt-passwords-with-cipher-tool/).

    Without this block, {{ product_name }} presents the key pair of its primary keystore. It does so only when that certificate allows TLS client authentication.

3. Put the certificate of that key pair in `<CDD_HOME>/repository/resources/security/client_trust_store.pem`. Replace the content of the file rather than adding to it. CDD refuses to start while the file trusts the default certificate of the pack beside the certificates of the deployment. It also refuses when the file trusts only the default certificate while CDD presents a certificate of its own.

    ```bash
    keytool -exportcert -rfc -alias cdd-client \
      -keystore <IS_HOME>/repository/resources/security/cdd-client.p12 -storepass <keystore-password> \
      > <CDD_HOME>/repository/resources/security/client_trust_store.pem
    ```

    CDD accepts every certificate that a CA in this file issued. Put a CA here only if it issues client certificates to {{ product_name }} alone.

    In a {{ product_name }} cluster, every node presents a client certificate. The nodes can share one key pair, or each node can have its own. With a key pair for each node, export the first certificate with `>` as above. Add the certificate of every other node with `>>`, so that the file holds them all. Restart CDD when you add a node. A CA of your own that issues client certificates only to the nodes avoids that restart.

4. Turn the check on in `<CDD_HOME>/repository/conf/deployment.yaml`, and restart CDD.

    ```yaml
    sync:
      addr:
        host: 10.0.0.12
        port: 8901
      require_client_cert: true
      client_trust_store: "client_trust_store.pem"
    ```

    CDD refuses to start with `require_client_cert` when the sync endpoints don't have a port of their own.

When {{ product_name }} presents no accepted certificate, the TLS handshake fails, CDD logs the reason, and {{ product_name }} can't sync to CDD or enable CDD for an organization.

!!! note
    - Never put a public CA in `client_trust_store.pem`: CDD would accept every certificate that CA issues.
    - The client certificate has to reach CDD. Don't terminate TLS for the sync port at a load balancer or proxy; pass the connection through to CDD.
    - With the default key pair of the pack, the check proves nothing, since its private key is public. Replace the default key pair first.

### Calls from CDD to {{ product_name }}

CDD calls the APIs of {{ product_name }} with the client credentials of each organization, like any other client. With `tls.mtls_enabled`, which is off in the pack, CDD also presents `server.crt` as a client certificate, when that certificate allows TLS client authentication. {{ product_name }} doesn't require it. CDD logs a warning on its first call to {{ product_name }} when `server.crt` doesn't allow TLS client authentication, and then calls {{ product_name }} without a client certificate.

## Secrets

Credentials never go into `deployment.yaml`. The configuration refers to them as `${NAME}`, and CDD reads each from the environment at start.

| Variable | Description | Needed |
| --- | --- | --- |
| `SERVICE_CREDENTIALS_ENCRYPTION_KEY` | Encrypts the stored per-organization credentials. | Always. |
| `AUTH_SERVER_ADMIN_PASSWORD` | The password of the sync credential, matching `admin_password` in `[customer_data_service]`. | Always. |
| `DB_PASSWORD` | The database password. | With an external database. |
| `BROKER_PASSWORD` | The ActiveMQ password. | With ActiveMQ. |

The pack ships `<CDD_HOME>/repository/conf/secrets.env` with every variable listed and every value empty, one `KEY=VALUE` per line, readable only by its owner. Fill in the file before the first start. A variable already set in the environment takes precedence over the file, so a secret manager or a Kubernetes Secret can supply the values instead. Keep a copy of `secrets.env` outside `<CDD_HOME>`: a new pack ships the file empty again.

### The encryption key

CDD encrypts the credentials {{ product_name }} sends for each organization (AES-256-GCM) with `SERVICE_CREDENTIALS_ENCRYPTION_KEY`. Generate a key for each installation:

```bash
openssl rand -base64 32
```

- Never reuse a key from another installation or from an example.
- Give every instance of one deployment the same key, and keep it unchanged: CDD can't read credentials encrypted with one key using another.
- Back up the key separately from the database. Without it, CDD can't read the stored credentials, and can't call {{ product_name }} for those organizations until each organization turns CDD off and on again.

## Message broker

Anything that can write to the CDD queues can make CDD unify profiles, so only CDD may read from or write to them.

- Run the broker on a private network that only the CDD instances can reach.
- Give CDD broker credentials of its own, limited to the CDD queues. Don't share them with other applications.
- Connect over TLS: set `message_queue.broker.addr` to an `ssl://` address of the STOMP over TLS connector of the broker. Add the CA of the broker to `trust_store.pem` unless a public CA issued its certificate. See [Configure the message broker]({{base_path}}/deploy/customer-data-directory/deployment-guide/#configure-the-message-broker).

## Security guidelines

Apply these with the [security guidelines]({{base_path}}/deploy/security/security-guidelines/) of {{ product_name }}.

### Product level

- Apply WSO2 updates to CDD and {{ product_name }} as they are released.
- Replace the default key pair on both servers, and remove the default certificate from `trust_store.pem`.
- Keep the sync port private, use a generated sync password, and require a client certificate on the sync port.
- Keep every credential out of `deployment.yaml`, and set the encryption key.
- Use an external database, not the inbuilt database.
- Keep `auth.cors_allowed_origins` to the origins that every organization needs, such as the Console. Add the origins of an organization's own apps in the **Allowed origins** setting of that organization.
- Give each application only the CDD scopes it uses.
- Avoid `DEBUG` logging in production.

### OS level

- Run CDD as its own user, without a login shell, owning `<CDD_HOME>`. Never run CDD as root.
- Make `secrets.env` and the private keys readable only by that user.
- Allow only the ports in [Network flows]({{base_path}}/deploy/customer-data-directory/deployment-guide/#network-flows) through the host firewall.

### Network level

- Expose only the public port, 8900, to the internet, and only as far as browsers and applications need it. {{ product_name }} reaches the sync port on a private address.
- Put the public port behind a gateway or reverse proxy that limits requests per client, the size of request bodies and the number of connections.
- Keep the database and the message broker on an internal network, reachable only from CDD, with TLS.
- Run two or more instances behind a load balancer for failover.
