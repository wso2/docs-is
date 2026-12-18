# Security guide

Secure Customer Data Directory (CDD) with deployment-specific certificates, a private sync listener, and credentials supplied at startup. For installation and configuration, see the [deployment guide]({{base_path}}/deploy/customer-data-directory/deployment-guide/).

## Certificates

The pack stores its TLS files in `<CDD_HOME>/repository/resources/security/`. For a container, use the directory you set in `tls.cert_dir`.

| File | Purpose |
| --- | --- |
| `server.crt`, `server.key` | The CDD server certificate and private key in PEM format. |
| `trust_store.pem` | Additional certificates CDD trusts when connecting to {{ product_name }} or the broker. CDD also trusts the operating system's CA certificates. |
| `client_trust_store.pem` | Certificates CDD trusts when the sync port [requires a client certificate](#require-a-client-certificate-on-the-sync-port). |

!!! warning "Replace the default key pair"
    The pack uses and trusts the default WSO2 Identity Server 7.3.0 certificate for `localhost`. The product ships with this certificate's private key.

    Replace the default key pair. Remove the default certificate from the trust stores before serving production traffic.

### Replace the CDD certificate

1. Get a PEM certificate and private key for the hostnames in `server_url` and `sync_url` where CDD terminates TLS. Use a certificate that browsers trust for any browser-facing endpoint.
2. Save the certificate as `server.crt` and the key as `server.key` in the CDD TLS directory. Give only the CDD user read access to the key.
3. To give the sync listener its own key pair, put its PEM files in the same directory. Set `sync.server_cert` and `sync.server_key` to their filenames in `deployment.yaml`. By default, the sync listener uses `server.crt` and `server.key`.

### Trust CDD in {{ product_name }}

On each {{ product_name }} node, import the CDD certificate or its issuing CA into the client truststore if the node doesn't already trust it. Get the certificate from a trusted source and verify its SHA-256 fingerprint at the `keytool` prompt.

Set `CDD_HOME` and `IS_HOME` in your shell to the installation directories. The following example imports `server.crt`:

```bash
keytool -importcert -alias cdd \
  -file "$CDD_HOME/repository/resources/security/server.crt" \
  -keystore "$IS_HOME/repository/resources/security/client-truststore.{{content.default_keystore_ext}}" \
  -storetype {{content.default_keystore_type}}
```

If the sync listener presents a different certificate that the node doesn't already trust, repeat the import with `-alias cdd-sync` and set `-file` to the sync certificate. When replacing a certificate, delete its old alias first if it exists. Run `keytool -delete -alias cdd` or `keytool -delete -alias cdd-sync` with the same truststore options. Restart {{ product_name }} to apply the changes.

### Trust {{ product_name }} in CDD

If the operating system doesn't already trust {{ product_name }} or the broker, get the issuing CA certificate or the self-signed server certificate from a trusted source. Assemble and verify the PEM bundle before replacing `trust_store.pem`. Remove the pack's default certificate from the new bundle.

If the operating system already trusts every certificate CDD needs, set `tls.trust_store` to `""` in `deployment.yaml`. CDD requires at least one certificate in any configured trust store file. Restart CDD to apply the changes.

## Protect the sync endpoints

{{ product_name }} sends CDD its users, profile schema, organizations, per-organization credentials and configuration on the sync endpoints, under `/t/<organization>/cds/api/v1/`:

| Method | Path |
| --- | --- |
| `POST` | `profiles/sync` |
| `POST` | `profile-schema/sync` |
| `POST` | `organizations/event-sync` |
| `POST` | `service-credentials/sync` |
| `POST` | `config/sync` |

The sync endpoints use HTTP Basic authentication over TLS. If you omit `sync.addr` or set it to the same address as `addr`, CDD serves these endpoints and accepts the sync credential on the public port.

1. **Keep the sync port private.** Set `sync.addr` to a separate listener and point `sync_url` in {{ product_name }} to its private HTTPS URL. Use a firewall rule or network policy to allow connections only from {{ product_name }}.

2. **Generate a sync password** with `openssl rand -base64 32`. Set the same value in both products as shown in [Connect CDD to {{ product_name }}]({{base_path}}/deploy/customer-data-directory/deployment-guide/#connect-cdd-to-wso2-identity-server). To rotate it, update the value and restart both products.

3. **Require a client certificate** as well as the sync credential in production.

## Require a client certificate on the sync port

Enable mutual TLS on the sync listener with `sync.require_client_cert`. CDD verifies the {{ product_name }} client certificate against `sync.client_trust_store` before it checks the sync credential. This setting applies only to the separate sync listener.

1. Create a dedicated key pair with the `clientAuth` extended key usage from a private CA, or generate a self-signed key pair. Store it in `<IS_HOME>/repository/resources/security/`. For example:

    ```bash
    keytool -genkeypair -alias cdd-client -keyalg RSA -keysize 2048 -validity 825 \
      -dname "CN=is-cdd-client" -ext EKU=clientAuth -ext KU=digitalSignature \
      -keystore "$IS_HOME/repository/resources/security/cdd-client.p12" \
      -storetype PKCS12
    ```

2. Add the following to `<IS_HOME>/repository/conf/deployment.toml` on each {{ product_name }} node. Set `CDD_CLIENT_KEYSTORE_PASSWORD` to the keystore password from step 1 in each node's environment before restarting it. See [Encrypt passwords with Cipher Tool]({{base_path}}/deploy/security/encrypt-passwords-with-cipher-tool/) for encrypted configuration values.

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

    Without this block, {{ product_name }} uses the primary keystore's certificate if it permits TLS client authentication.

3. Replace `client_trust_store.pem` in the CDD TLS directory with the client certificate or its issuing CA. If you used a self-signed key pair in step 1, export the certificate with `keytool` and copy `cdd-client.pem` to `client_trust_store.pem`:

    ```bash
    keytool -exportcert -rfc -alias cdd-client \
      -keystore "$IS_HOME/repository/resources/security/cdd-client.p12" \
      -file cdd-client.pem
    ```

    In a cluster, the nodes can share one key pair or use individual key pairs. Export each individual certificate to a separate PEM file. Combine all node certificates, including those already in use, into one bundle before replacing `client_trust_store.pem`. You can also use a private CA that issues client certificates only to your {{ product_name }} nodes. Restart CDD after modifying the bundle.

4. Set `require_client_cert` and `client_trust_store` under the existing `sync` block in `<CDD_HOME>/repository/conf/deployment.yaml`. Keep the private `sync.addr` for your deployment and restart CDD.

    ```yaml
    sync:
      addr:
        host: 10.0.0.12
        port: 8901
      require_client_cert: true
      client_trust_store: "client_trust_store.pem"
    ```

    !!! note
        If a load balancer or proxy fronts the sync listener, use TCP passthrough so CDD receives the client certificate.

### Calls from CDD to {{ product_name }}

CDD uses each organization's OAuth client credentials to call {{ product_name }}. The pack leaves `tls.mtls_enabled` off. If enabled, CDD also presents `server.crt` when that certificate permits TLS client authentication.

## Secrets

Use `${NAME}` placeholders for secrets in `deployment.yaml`. CDD reads their values from the environment at startup.

| Variable | Description | Needed |
| --- | --- | --- |
| `SERVICE_CREDENTIALS_ENCRYPTION_KEY` | Encrypts each organization's stored credentials. | To enable CDD for an organization. |
| `AUTH_SERVER_ADMIN_PASSWORD` | The password of the sync credential, matching `admin_password` in `[customer_data_service]`. | Always. |
| `DB_PASSWORD` | The database password. | With an external database. |
| `BROKER_PASSWORD` | The ActiveMQ password. | With ActiveMQ. |

For the pack, set values in `<CDD_HOME>/repository/conf/secrets.env`, one `KEY=VALUE` per line, and restrict access to the CDD user. Environment variables take precedence over this file. In a container, pass the values as environment variables.

### Generate the encryption key

Generate a unique `SERVICE_CREDENTIALS_ENCRYPTION_KEY` for each deployment:

```bash
openssl rand -base64 32
```

Use the same key on every CDD instance in the deployment. Back it up separately from the database. CDD needs the original key to decrypt stored credentials.

If you lose the key, update the environment variable or `secrets.env` entry that supplies it. Restart every CDD instance with the same replacement key. After all instances restart, disable and re-enable CDD for each affected organization to provision new credentials. CDD doesn't sync changes made in {{ product_name }} while it's disabled, so re-enable it right away, ideally in a maintenance window. See [Disable Customer Data Directory]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/#disable-customer-data-directory).

## Security guidelines

Apply these with the [security guidelines]({{base_path}}/deploy/security/security-guidelines/) of {{ product_name }}.

### Product configuration

- Keep CDD and {{ product_name }} up to date.
- Grant applications only the [CDD scopes]({{base_path}}/guides/customer-data/get-started/set-up-api-access/) they need.
- Avoid `DEBUG` logging in production.

### Operating system

- Run CDD as a dedicated non-root user without a login shell.
- Limit access to `secrets.env` and private keys to the CDD user.
- Allow only the ports in [Network flows]({{base_path}}/deploy/customer-data-directory/deployment-guide/#network-flows) through the host firewall.

### Network

- [Limit public requests]({{base_path}}/deploy/customer-data-directory/deployment-guide/#limit-public-requests) at the gateway or ingress.
- Keep the database on a private network and require TLS for connections from CDD. For ActiveMQ, follow [Configure the message broker]({{base_path}}/deploy/customer-data-directory/deployment-guide/#configure-the-message-broker).
