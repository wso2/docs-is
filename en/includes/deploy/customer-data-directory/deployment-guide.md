# Deploy the Customer Data Directory

The Customer Data Directory (CDD) runs as its own service beside {{ product_name }}. {{ product_name }} signs users in, issues tokens, and owns users and their attributes. CDD keeps customer profiles: what users do across your applications, before and after they sign in.

This guide covers installing CDD, connecting it to {{ product_name }}, and planning a production deployment. To secure the deployment, see the [security guide]({{base_path}}/deploy/customer-data-directory/security-guide/).

## Architecture

{{ product_name }} and CDD are separate installations that communicate only over HTTPS.

| | {{ product_name }} | CDD |
| --- | --- | --- |
| Role | Signs users in, issues tokens, owns users, user attributes and organizations. | Owns profiles, the profile schema, unification rules and consent. |
| Ships as | The {{ product_name }} distribution and its updates. | The CDD pack and its updates. |
| Configured in | `<IS_HOME>/repository/conf/deployment.toml` | `<CDD_HOME>/repository/conf/deployment.yaml` |
| Default ports | 9443 | 8900 for the public APIs, 8901 for the sync endpoints. |
| Stores data in | Its own databases. | Its own database. |

CDD listens on two ports:

- **The public port** (`addr`, 8900) serves the CDD APIs that applications and the **Customer Data** pages of the Console call.
- **The sync port** (`sync.addr`, 8901) serves the sync endpoints. Only {{ product_name }} calls them, to send CDD its users, profile schema, organizations and per-organization credentials. With the settings of the pack, the public port doesn't serve these endpoints.

!!! warning "Keep the sync port separate"
    The two ports stay separate only while `sync.addr` names an address other than `addr`. Without it, or with `sync.addr` the same as `addr`, CDD serves the sync endpoints on the public port and accepts the sync credential there. Keep the `sync` block in every `deployment.yaml` you write.

| From | To | For |
| --- | --- | --- |
| {{ product_name }} | CDD, sync port | User, user attribute, session and organization events; enabling an organization; the credentials CDD uses for that organization. |
| CDD | {{ product_name }} | Tokens, token introspection, user attributes, applications, users and organizations. |
| Applications | CDD, public port | The CDD APIs, with access tokens that {{ product_name }} issues. |
| Browsers | CDD, public port | The **Customer Data** pages of the Console, and anonymous profiles. |

## Before you begin

- {% if is_version == "7.3.0" %}{{ product_name }} {{ is_version }} receives its side of the integration through WSO2 Updates, from update level **27**. Update {{ product_name }} to update level 27 or later. See [updating WSO2 products](https://updates.docs.wso2.com/en/latest/). To check, after you [connect CDD](#connect-cdd-to-wso2-identity-server) and restart {{ product_name }}, `<IS_HOME>/repository/conf/identity/identity.xml` holds a `<SyncURL>` element. An older update level drops the setting without an error, and {{ product_name }} sends nothing to CDD.{% else %}Use a {{ product_name }} release that includes the CDD integration.{% endif %}
- Pick the CDD pack for the machine: `choreo-cdd-<os>-<arch>-<version>.zip`. CDD runs on Linux and macOS on x86_64 (`amd64`) and ARM64 (`arm64`), and on Windows on x86_64. CDD ships as a single executable and needs no Java runtime.
- For production, provision a database: PostgreSQL, MySQL 8.0.17 or later, SQL Server 2022 or later, or Oracle Database 21c or 23ai. The inbuilt database isn't recommended for production. See [Configure the database](#configure-the-database).

## Install CDD

1. Verify the pack against the `.sha256` file published with it, and extract the pack. This guide refers to the extracted directory as `<CDD_HOME>`.

    ```bash
    unzip choreo-cdd-linux-amd64-<version>.zip -d /opt
    cd /opt/choreo-cdd-<version>
    ```

    | Path | Holds |
    | --- | --- |
    | `bin/cdd`, `bin/start.sh` | CDD, and a script that starts CDD in the foreground. `cdd.exe` and `start.bat` on Windows. |
    | `repository/conf/deployment.yaml` | The configuration. |
    | `repository/conf/secrets.env` | The secrets, shipped empty for you to fill in. |
    | `repository/database/` | The inbuilt database, when you use it. |
    | `repository/dbscripts/` | The schema for each external database. |
    | `repository/resources/security/` | The TLS certificates and trust stores. |

    On macOS, if you downloaded the pack with a browser and extracted it in Finder, clear the quarantine flag once: `xattr -dr com.apple.quarantine <CDD_HOME>`.

2. Fill in `repository/conf/secrets.env`. At least set `SERVICE_CREDENTIALS_ENCRYPTION_KEY` and `AUTH_SERVER_ADMIN_PASSWORD`. See [Secrets]({{base_path}}/deploy/customer-data-directory/security-guide/#secrets).

3. For production, [configure the database](#configure-the-database) before the first start.

4. Start CDD.

    ```bash
    bin/start.sh            # or bin/cdd start
    ```

    CDD runs in the foreground and logs to standard output. To stop CDD, press Ctrl+C or send it SIGTERM. In production, run CDD under a service manager such as systemd, or in a container.

5. Check that CDD is up. The health endpoints answer without a token, on both ports.

    | Endpoint | Answers when |
    | --- | --- |
    | `GET /cds/api/v1/health` | The process serves requests. |
    | `GET /cds/api/v1/ready` | The database answers as well. |

    At start, `cdd start` prints a warning on standard error when CDD still uses the default certificate of the pack. This warning is not written to the CDD logs. CDD logs a warning when the sync password or the encryption key is empty. CDD also logs the addresses of its public port and its sync port, which the `server_url` and `sync_url` of {{ product_name }} must reach.

## Configure the database

CDD starts on an inbuilt SQLite database, so you can try it with nothing else installed. The inbuilt database isn't recommended for production.

For production, use an external database:

1. Create a database and a user for CDD that owns its tables.

    - **PostgreSQL:** the schema creates the `pg_trgm` extension, so the user that applies it needs permission to create extensions, or a database administrator creates the extension first.
    - **SQL Server:** create the database with the `Latin1_General_100_BIN2` collation.
    - **Oracle:** use a pluggable database.

2. Apply the schema for your database from `<CDD_HOME>/repository/dbscripts/`: `postgres.sql`, `mysql.sql`, `mssql.sql` or `oracle.sql`. For example, for PostgreSQL:

    ```bash
    psql -h db.internal.example.com -U cdduser -d cdddb -f repository/dbscripts/postgres.sql
    ```

3. Point `datasource` in `<CDD_HOME>/repository/conf/deployment.yaml` at the database.

    ```yaml
    datasource:
      type: "postgres"
      hostname: "db.internal.example.com"
      port: 5432
      username: "cdduser"
      password: "${DB_PASSWORD}"
      name: "cdddb"
      sslmode: verify-full
    ```

    | Setting | Description |
    | --- | --- |
    | `type` | `postgres`, `mysql`, `mssql` or `oracle`. `sqlite`, or no value, selects the inbuilt database. |
    | `hostname`, `port` | The address of the database server. |
    | `username` | The database user. |
    | `password` | Keep `${DB_PASSWORD}`, and set `DB_PASSWORD` in `secrets.env` or the environment. |
    | `name` | The database name. For Oracle, the service name of the pluggable database. |
    | `sslmode` | `disable`, `require`, `verify-ca` or `verify-full`. Use `verify-ca` or `verify-full` in production. |

    Connection pool settings go under `datasource.<type>`, for example `datasource.postgres.max_open_conns`. Each instance holds its own pool, so size the database for the total across your instances.

4. Start CDD and check `GET /cds/api/v1/ready`.

## Connect CDD to {{ product_name }}

1. Add the following to `<IS_HOME>/repository/conf/deployment.toml` and restart {{ product_name }}.

    ```toml
    [customer_data_service]
    enable = true
    server_url = "https://cdd.example.com"
    sync_url = "https://cdd-sync.internal.example.com:8901"
    admin_username = "cdd-sync"
    admin_password = "$env{CDD_SYNC_PASSWORD}"
    ```

    | Property | Description |
    | --- | --- |
    | `enable` | Turns on the integration. Without the block, no part of the integration runs. |
    | `server_url` | The public address of CDD: the public port, `addr`. The Console calls CDD here from the browser. |
    | `sync_url` | Where {{ product_name }} sends its sync calls: the sync port, `sync.addr`, on a private address. See [Protect the sync endpoints]({{base_path}}/deploy/customer-data-directory/security-guide/#protect-the-sync-endpoints). |
    | `admin_username`, `admin_password` | The sync credential {{ product_name }} presents to CDD. The two servers share this secret; it isn't a user account. |

    Keep the password out of the file. See [Set passwords using environment variables]({{base_path}}/deploy/security/set-passwords-using-environment-variables-or-system-properties/) and [Encrypt passwords with Cipher Tool]({{base_path}}/deploy/security/encrypt-passwords-with-cipher-tool/).

    !!! note "{{ product_name }} clusters"
        Every node of a {{ product_name }} cluster calls CDD. Add this block to the `deployment.toml` of every node, and import the CDD certificate into the client trust store of every node. With a client certificate on the sync port, give every node the `[customer_data_service.client_certificate]` block and its keystore as well. See [Require a client certificate on the sync port]({{base_path}}/deploy/customer-data-directory/security-guide/#require-a-client-certificate-on-the-sync-port).

2. Match the settings in `<CDD_HOME>/repository/conf/deployment.yaml`, and restart CDD.

    | Setting | Value |
    | --- | --- |
    | `auth_server.host`, `auth_server.port` | The host and HTTPS port of {{ product_name }}. |
    | `auth_server.admin_username` | The same as `admin_username` above. |
    | `AUTH_SERVER_ADMIN_PASSWORD` in `secrets.env` | The same as `admin_password` above. |
    | `addr.host`, `addr.port` | The address of the public port. `127.0.0.1:8900` in the pack. |
    | `sync.addr.host`, `sync.addr.port` | The address of the sync port. `127.0.0.1:8901` in the pack. Bind it to a private interface only. |
    | `server_url` | The public base URL of CDD, the same as `server_url` above. |
    | `auth.cors_allowed_origins` | The browser origins allowed on every request, for the apps that every organization uses, such as the Console. Include the origin of {{ product_name }}. Don't add the origins of an organization's own apps here: add them in the [**Allowed origins**]({{base_path}}/guides/customer-data/administration/configure-access-and-retention/#allow-browser-origins) setting of that organization, where they apply only to its requests. |
    | `auth_server.cookieDomain` | A domain that covers the hosts of both CDD and {{ product_name }}, for anonymous profiles at sign-in. |

    {% if is_version == "7.3.0" %}The defaults of the pack match a default {{ product_name }} on the same host, except for the secrets.{% endif %}

3. Make sure each server trusts the certificate of the other. See [Certificates]({{base_path}}/deploy/customer-data-directory/security-guide/#certificates).{% if is_version == "7.3.0" %} A pack and a default {{ product_name }} on the same host already trust each other.{% endif %}

4. Enable CDD for each root organization. See [Enable Customer Data Directory]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/).

    When an organization enables CDD, {{ product_name }} creates an application for CDD in the organization and sends CDD its client credentials. CDD verifies the credentials, stores them encrypted with `SERVICE_CREDENTIALS_ENCRYPTION_KEY`, and uses them for its calls to {{ product_name }} for that organization. CDD then synchronizes the profile attributes of the organization with its user attributes.

    !!! warning "Set the encryption key first"
        Without `SERVICE_CREDENTIALS_ENCRYPTION_KEY`, CDD refuses the credentials {{ product_name }} sends. Set the key before you enable the first organization.

## Deployment patterns

Choose a pattern based on the availability you need. Each pattern below builds on the previous one.

### Evaluation

One instance on the host of {{ product_name }}, with the inbuilt database, the in-memory queue and the default certificates: the pack as extracted, with `secrets.env` filled in. Don't use this pattern for real traffic.

### Single instance

One instance with an external database and certificates issued for the deployment, running as a service. CDD is unavailable while it restarts. Add ActiveMQ if queued unification work must survive a restart.

### High availability

Two or more instances behind a load balancer, sharing:

- the same `deployment.yaml`
- the same secrets, including `SERVICE_CREDENTIALS_ENCRYPTION_KEY`
- one external database
- one ActiveMQ broker. See [Configure the message broker](#configure-the-message-broker).

The instances share nothing else, so any instance can serve any request. Make the database and the broker highly available as well.

Put the sync ports of the instances behind an internal load balancer, separate from the public one, and set `sync_url` in {{ product_name }} to its address. With `sync.require_client_cert`, the load balancer must pass the TCP connection through to CDD (layer 4) and not terminate TLS, or the client certificate of {{ product_name }} never reaches CDD. See [Require a client certificate on the sync port]({{base_path}}/deploy/customer-data-directory/security-guide/#require-a-client-certificate-on-the-sync-port).

Each instance keeps short-lived caches of the profile schema, the unification rules and the allowed CORS origins. A change can take up to the cache lifetime, 30 seconds by default, to reach every instance. The cache that maps organization handles to organization IDs keeps entries for 300 seconds by default. Keep the lifetimes in `cache` short when you run more than one instance.

## Configure the message broker

CDD connects to ActiveMQ over STOMP. It can't use the OpenWire ports of the broker, such as 61616 and 61617.

1. On the broker, add a STOMP over TLS transport connector, with an `sslContext` that holds the key pair of the broker. For example, in `conf/activemq.xml`:

    ```xml
    <transportConnector name="stomp+ssl" uri="stomp+ssl://0.0.0.0:61612"/>
    ```

2. Create a broker user for CDD, limited to the CDD queues. See [Message broker]({{base_path}}/deploy/customer-data-directory/security-guide/#message-broker).

3. Set `message_queue` in the `deployment.yaml` of every instance, and set `BROKER_PASSWORD` in `secrets.env` or the environment.

    ```yaml
    message_queue:
      type: "activemq"
      broker:
        addr: "ssl://broker.internal.example.com:61612"
        username: "cdd"
        password: "${BROKER_PASSWORD}"
        profile_queue_name: "/queue/cds-profile-unification"
        schema_sync_queue_name: "/queue/cds-schema-sync"
    ```

    | Setting | Description |
    | --- | --- |
    | `type` | `activemq`. `memory`, or no value, selects the in-memory queue of the instance. |
    | `broker.addr` | The STOMP over TLS connector of the broker, as `ssl://<host>:<port>`. Use `ssl://`, not `stomp+ssl://`. `tcp://<host>:<port>` connects without TLS. |
    | `broker.username`, `broker.password` | The broker user of CDD. Keep `${BROKER_PASSWORD}`. |
    | `broker.profile_queue_name`, `broker.schema_sync_queue_name` | The queues CDD uses. Use the same names on every instance. |

4. If a private CA issued the certificate of the broker, add that CA to `trust_store.pem`. See [Message broker]({{base_path}}/deploy/customer-data-directory/security-guide/#message-broker).

5. Restart CDD. CDD doesn't start while it can't reach the broker.

## Plan for outages

While CDD, or the load balancer in front of its sync ports, is unavailable, sign-in, registration and profile updates in {{ product_name }} keep working. {{ product_name }} retries the sync of user creation, user attribute values and user deletion right away, and sends every other change once. It doesn't hold changes back to send later, so a change it can't deliver during an outage doesn't reach CDD when CDD is back. {{ product_name }} logs a warning for each change it can't sync.

- With more than one instance, restart the instances one at a time, so that the load balancers always have an instance to send requests to.
- With the in-memory queue, a restart loses the unification work still in the queue. Use ActiveMQ to keep it.
- After an outage, bring CDD back in sync with {{ product_name }}. See [Bring CDD back in sync]({{base_path}}/guides/customer-data/#bring-cdd-back-in-sync).
- A user deleted in {{ product_name }} during an outage keeps a profile in CDD. Find the profile by the `user_id` of the user, and delete it with the API. See [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/) and [Delete a profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#delete-a-profile).

## Network flows

| From | To | Port | Route | Authentication | For |
| --- | --- | --- | --- | --- | --- |
| {{ product_name }} | CDD | 8901 | A private address | The sync credential, and a client certificate when `sync.require_client_cert` is on | Events, enablement, per-organization credentials. |
| CDD | {{ product_name }} | 9443 | Any | The client credentials of the organization | Tokens, introspection, user attributes, applications, users, organizations. |
| Applications | CDD | 8900 | The public route | Access tokens with the `iam-cds` audience | The CDD APIs. |
| Browsers | CDD | 8900 | The public route | Access tokens, or the profile cookie | The Console; anonymous profiles. |
| CDD | The database | The port of the database | Private | User name and password, over TLS | The database. |
| CDD | ActiveMQ | The STOMP over TLS port of the broker, for example 61612 | Private | User name and password, over TLS | The queues. |

Expose only port 8900 through the load balancer or ingress that applications and browsers reach. Never route port 8901 from the public route. See [Protect the sync endpoints]({{base_path}}/deploy/customer-data-directory/security-guide/#protect-the-sync-endpoints).

Put the public port behind a gateway or reverse proxy that limits requests per client, the size of request bodies and the number of connections. CDD doesn't enforce these limits itself.

## Containers

CDD suits a container as it ships: one process in the foreground, logs on standard output, stopped with SIGTERM.

The CDD image is on Docker Hub as [`wso2/customer-data-directory`](https://hub.docker.com/r/wso2/customer-data-directory). It runs CDD as a non-root user (UID 10001), with `/app` as the CDD home. It holds no key pair and no secrets, so you provide them:

- Mount your `deployment.yaml` at `/app/repository/conf/deployment.yaml`. Set `addr.host` and `sync.addr.host` to `0.0.0.0`, so that both ports accept connections from outside the container.
- Mount the TLS material at `/etc/certs`, and set `tls.cert_dir` to `/etc/certs`. The directory holds `server.crt`, `server.key` and `trust_store.pem`, and `client_trust_store.pem` when the sync port requires a client certificate. UID 10001 must be able to read the files.
- Pass secrets as environment variables. The image doesn't read `repository/conf/secrets.env`.
- Publish port 8900 to the public route. The image declares only port 8900, so publish port 8901 yourself, and only on the internal network that {{ product_name }} uses, for example as a separate cluster-internal service.

For example, with Docker:

```bash
docker run -d --name cdd \
  -p 8900:8900 \
  -p <private_ip>:8901:8901 \
  -v /opt/cdd/deployment.yaml:/app/repository/conf/deployment.yaml:ro \
  -v /opt/cdd/certs:/etc/certs:ro \
  --env-file /opt/cdd/cdd.env \
  wso2/customer-data-directory:<version>
```

On any container platform:

- Probe `/cds/api/v1/health` for liveness and `/cds/api/v1/ready` for readiness.
- On Kubernetes, set `terminationGracePeriodSeconds` above `shutdown.grace_period_seconds`.

## Monitor

| Signal | Source |
| --- | --- |
| Liveness | `GET /cds/api/v1/health` |
| Readiness: the database answers | `GET /cds/api/v1/ready` |
| Configuration problems | The warnings that `cdd start` prints and CDD logs at start. |
| Logs | The application, access and audit logs, on standard output or in `repository/logs/`. |

Readiness doesn't cover the message broker. With ActiveMQ, watch the logs as well:

- CDD doesn't start while it can't reach the broker. It logs `Failed to start the profile worker.` and exits. In a container, a restart loop at start can come from the broker.
- When CDD loses the broker while it runs, `/cds/api/v1/ready` still answers. CDD logs errors that start with `activemq: connection lost`, and reconnects on its own at growing intervals. It logs `activemq: reconnected successfully` once the broker is back. Alert on `activemq: connection lost`.

## Backup and recovery

| What | How |
| --- | --- |
| An external database | Its own backups, for example `pg_dump` or continuous archiving for PostgreSQL. |
| The inbuilt database | `repository/database/cds.db`, with CDD stopped. |
| `SERVICE_CREDENTIALS_ENCRYPTION_KEY` | In your secret manager, separately from the database backups. |
| `deployment.yaml`, `secrets.env` and the TLS material | With the rest of your configuration. |

To restore, restore the database with the same encryption key, then the configuration, and start CDD. Users and their attributes stay in {{ product_name }}.

## Production checklist

| Area | Check |
| --- | --- |
| {{ product_name }} | {% if is_version == "7.3.0" %}Updated to update level 27 or later, with{% else %}A release that includes the CDD integration, with{% endif %} the `[customer_data_service]` block in place. |
| Pattern | The deployment pattern fits the availability you need. |
| Database | An external database, with TLS. Not the inbuilt database. |
| Queue | ActiveMQ for more than one instance, on a private network, with TLS. |
| Hostnames | `addr`, `sync.addr` and `server_url` are set for the names of the deployment. |
| Sync endpoints | `sync.addr` is set to an address other than `addr`. The sync endpoints are reached by {{ product_name }} on a private address only, with a generated sync password and a client certificate. |
| Public port | Behind a gateway or proxy that limits requests, body size and connections. |
| Certificates | The default key pair is replaced on both sides, each side trusts the other, `trust_store.pem` no longer trusts the default certificate, and `cdd start` prints no certificate warning. |
| Secrets | Out of `deployment.yaml`; the encryption key is set, identical on every instance, and backed up. |
| Hardening | The [security guidelines]({{base_path}}/deploy/customer-data-directory/security-guide/#security-guidelines) are applied. |
| Operations | Health checks, log collection and backups are in place. |
