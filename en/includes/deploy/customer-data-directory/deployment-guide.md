# Deployment guide

Install Customer Data Directory (CDD) as a separate service and connect it to {{ product_name }}. For production, follow the [security guide]({{base_path}}/deploy/customer-data-directory/security-guide/) before you enable CDD for an organization.

## Architecture

{{ product_name }} and CDD use separate databases and communicate over HTTPS. The CDD pack configures two listeners:

- **The public port** (`addr`, 8900) serves the CDD APIs that applications and the **Customer Data** pages of the Console call.
- **The sync port** (`sync.addr`, 8901) receives data and configuration changes from {{ product_name }}. See [Data sync with {{ product_name }}]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).

!!! warning "Keep the sync port separate"
    Set `sync.addr` to a separate private listener. If you leave `sync.addr.port` unset or set `sync.addr` to the same address as `addr`, CDD serves the sync endpoints and accepts the sync credential on the public port.

## Before you begin

- {% if is_version != "7.3.0" %}Use a {{ product_name }} release that includes the CDD integration. {% endif %}For {{ product_name }} 7.3.0, use update level 27 or later. See [Update WSO2 products](https://updates.docs.wso2.com/en/latest/).
- Go to the [Customer Data Directory product page](https://choreolabs.com/customer-identity/customer-data-directory/) to download `choreo-cdd-<os>-<arch>-<version>.zip` and its `.sha256` file. Choose `amd64` or `arm64` for Linux or macOS (`darwin`). For Windows, choose `amd64`.
- For production, provision PostgreSQL, MySQL 8.0.17 or later, SQL Server 2022, or Oracle Database 21c or 23ai.

## Install CDD

1. Verify the pack against the `.sha256` file, then extract it and open a terminal in the extracted directory. This guide refers to that directory as `<CDD_HOME>`.

    On macOS, if Finder quarantines the extracted pack, run `xattr -dr com.apple.quarantine .` from `<CDD_HOME>` after verifying the checksum.

2. Set `SERVICE_CREDENTIALS_ENCRYPTION_KEY` and `AUTH_SERVER_ADMIN_PASSWORD` in `repository/conf/secrets.env` or in the environment. See [Secrets]({{base_path}}/deploy/customer-data-directory/security-guide/#secrets).

3. For a local evaluation, start CDD with `bin/start.sh` on Linux or macOS, or `bin\start.bat` on Windows. CDD runs in the foreground. Press Ctrl+C to stop it. For production, configure the database and complete the connection steps before starting CDD.

## Configure the database

The pack defaults to an embedded SQLite database. For production, configure an external database:

1. Create a database and a user for CDD that owns its tables.

    - **PostgreSQL:** If the CDD user cannot create the `pg_trgm` extension, ask a database administrator to create it before you apply the schema.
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
    | `type` | `postgres`, `mysql`, `mssql`, or `oracle`. The pack uses `sqlite` by default. |
    | `hostname`, `port` | The address of the database server. |
    | `username` | The database user. |
    | `password` | Keep `${DB_PASSWORD}`, and set `DB_PASSWORD` in `secrets.env` or the environment. For PostgreSQL, use a password without spaces or backslashes that doesn't start with a single quote. |
    | `name` | The database name. For Oracle, the service name of the pluggable database. |
    | `sslmode` | `disable`, `require`, `verify-ca`, or `verify-full`. In production, use `verify-full` and configure the database client's CA trust. For PostgreSQL with a private CA, set `PGSSLROOTCERT` in the CDD environment to the CA certificate's path. |

    Connection pool settings go under `datasource.<type>`, for example `datasource.postgres.max_open_conns`. Each instance holds its own pool, so size the database for the total across your instances.

## Connect CDD to {{ product_name }}

1. In `<CDD_HOME>/repository/conf/deployment.yaml`, set the following values for your deployment:

    | Setting | Value |
    | --- | --- |
    | `auth_server.host`, `auth_server.port` | The host and HTTPS port of {{ product_name }}. |
    | `auth_server.admin_username` | The username for the shared sync credential, for example `cdd-sync`. |
    | `addr.host`, `addr.port` | The CDD public listener. The pack uses `127.0.0.1:8900`. |
    | `sync.addr.host`, `sync.addr.port` | The CDD sync listener. The pack uses `127.0.0.1:8901`. Bind it to a private interface. |
    | `server_url` | The public CDD base URL, for example `https://cdd.example.com`. Include the port if it differs from the default HTTPS port. |
    | `auth.cors_allowed_origins` | The browser origins shared by all organizations. Include the {{ product_name }} Console origin. Configure app-specific origins in [the organization's **Allowed origins** setting]({{base_path}}/guides/customer-data/administration/configure-access-and-retention/#allow-browser-origins). |
    | `auth_server.cookieDomain` | For anonymous profile linking at sign-in, a parent domain shared by the CDD and {{ product_name }} hosts, for example `example.com`. |

2. Configure [certificate trust]({{base_path}}/deploy/customer-data-directory/security-guide/#certificates) between the two services. Start or restart CDD and check `GET /cds/api/v1/ready`. In production, run CDD under a service manager such as systemd or [in a container](#containers).

3. Add the following to `<IS_HOME>/repository/conf/deployment.toml` on every {{ product_name }} node:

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
    | `enable` | Enables the integration. |
    | `server_url` | The same public base URL as `server_url` in CDD. The Console calls CDD at this URL. |
    | `sync_url` | The private HTTPS URL for the CDD sync listener. See [Protect the sync endpoints]({{base_path}}/deploy/customer-data-directory/security-guide/#protect-the-sync-endpoints). |
    | `admin_username` | The same value as `auth_server.admin_username` in CDD. |
    | `admin_password` | Set `CDD_SYNC_PASSWORD` in the {{ product_name }} environment to the same value as `AUTH_SERVER_ADMIN_PASSWORD` in CDD. See [Set passwords using environment variables]({{base_path}}/deploy/security/set-passwords-using-environment-variables-or-system-properties/). |

    {% if is_version == "7.3.0" %}For a local evaluation with both products on the same host, use `https://localhost:8900` for `server_url`, `https://localhost:8901` for `sync_url`, and `admin` for `admin_username` to match the pack defaults.{% endif %}

4. Restart {{ product_name }}. Verify that `<IS_HOME>/repository/conf/identity/identity.xml` contains the `<SyncURL>` element under `<CustomerDataService>`.

5. [Enable CDD for each root organization]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/). CDD uses `SERVICE_CREDENTIALS_ENCRYPTION_KEY` to store the credentials it receives when you enable an organization.

## Deployment patterns

Choose a single instance if you can accept downtime during restarts. Use multiple instances to keep CDD available during planned maintenance.

### Evaluation

Run one instance on the same host as {{ product_name }}. For local evaluation, use the embedded database, in-memory queue, and default certificates.

### Single instance

Run one instance with an external database and certificates issued for the deployment. Use ActiveMQ if queued unification work must survive a CDD restart.

### High availability

Two or more instances behind a load balancer, sharing:

- the same `deployment.yaml`
- the same secrets, including `SERVICE_CREDENTIALS_ENCRYPTION_KEY`
- one external database
- one ActiveMQ broker endpoint. See [Configure the message broker](#configure-the-message-broker).

Make the database and broker highly available as well.

Put the sync ports behind an internal load balancer and set `sync_url` in {{ product_name }} to its HTTPS URL. With [mutual TLS]({{base_path}}/deploy/customer-data-directory/security-guide/#require-a-client-certificate-on-the-sync-port), use TCP passthrough so CDD receives the client certificate.

Changes can take up to 30 seconds to reach all instances for profile schema, unification rules, and allowed origins, or up to 300 seconds for organization lookups. Keep the cache lifetimes short in the `cache` configuration.

## Configure the message broker

You operate the ActiveMQ broker and its storage. CDD uses the same queues across organizations. Queue readers can see personal data, and queue writers can submit jobs outside the CDD API's authorization checks.

1. Configure the broker's `sslContext` with its key pair. In `conf/activemq.xml`, add a [STOMP over TLS connector](https://activemq.apache.org/components/classic/documentation/stomp) under `transportConnectors`:

    ```xml
    <transportConnector name="stomp+ssl" uri="stomp+ssl://0.0.0.0:61612"/>
    ```

2. Keep the broker on a private network. Allow only CDD instances to reach the STOMP listener and restrict broker administration to authorized operators. Disable anonymous access. Create the two queues shown below and grant a dedicated CDD user read and write access only to those queues.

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

    In `broker.addr`, use `ssl://` with the broker's `stomp+ssl` connector. Use the same queue names on every CDD instance in the deployment. Store the broker password in a secret manager and rotate it on both the broker and CDD. Restart CDD to load the new password.

4. If a private CA issued the broker certificate, add that CA to [the CDD outbound trust store]({{base_path}}/deploy/customer-data-directory/security-guide/#trust-wso2-identity-server-in-cdd).

5. Use encrypted storage for the broker's message store and backups. Apply access and retention controls for personal data to stored messages, including any dead-letter queues and backups.

6. Restart CDD.

## Plan for outages

{{ product_name }} continues to serve users when CDD or its sync load balancer is unavailable. It retries user creation, attribute value updates, and user deletions once on transient failures. It sends other sync events once. After the last failed attempt, {{ product_name }} logs the failure and discards the sync event.

After recovery, [bring CDD back in sync]({{base_path}}/guides/customer-data/#bring-cdd-back-in-sync). For missed deletions, find `POST_DELETE_USER_WITH_ID` sync warnings in `<IS_HOME>/repository/logs/wso2carbon.log`. Use the tenant and user ID from each warning to [search for the profile]({{base_path}}/guides/customer-data/profiles/search-profiles/#search-by-exact-values) with `filter=user_id eq <user-id>`. Then [delete the remaining profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#delete-a-profile) through the API.

For planned maintenance, restart highly available instances one at a time. Restarting an instance with an in-memory queue discards its queued unification work.

## Network flows

| From | To | Port | Route | Authentication | For |
| --- | --- | --- | --- | --- | --- |
| {{ product_name }} | CDD | 8901 | A private address | The sync credential, and a client certificate when `sync.require_client_cert` is on | Events, enablement, per-organization credentials. |
| CDD | {{ product_name }} | 9443 | The configured HTTPS endpoint | The client credentials of the organization | Tokens, introspection, user attributes, applications, users, organizations. |
| Applications | CDD | 8900 | The public route | [JWT access tokens]({{base_path}}/guides/customer-data/get-started/set-up-api-access/) with the `iam-cds` audience and required scopes | The CDD APIs. |
| Browsers | CDD | 8900 | The public route | Access tokens, or the profile cookie | The Console; anonymous profiles. |
| CDD | The database | The port of the database | Private | User name and password, over TLS | The database. |
| CDD | ActiveMQ | The STOMP over TLS port of the broker, for example 61612 | Private | User name and password, over TLS | The queues. |

Expose only port 8900 through the load balancer or ingress that applications and browsers reach. Never route port 8901 from the public route. See [Protect the sync endpoints]({{base_path}}/deploy/customer-data-directory/security-guide/#protect-the-sync-endpoints).

### Limit public requests

CDD enforces HTTP timeouts and relies on the gateway or ingress for rate limits and maximum request body size. Set per-client request rates, maximum body size, and concurrent connection limits there. Restrict direct access to the public listener to the gateway or ingress. Apply the limits to authenticated organization routes as well. Bearer-token requests to those routes can trigger database reads and token introspection in {{ product_name }}.

The Helm chart's optional NGINX `limit_req` annotation is off by default. If you use it, configure the matching [`limit_req_zone`](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html#limit_req_zone) and rate in the ingress controller. The chart supplies the zone name and burst setting. The controller must allow the snippet annotation. Set the [request body size limit](https://kubernetes.github.io/ingress-nginx/user-guide/nginx-configuration/annotations/#custom-max-body-size) separately.

## Containers

Build an image from the [CDD source release](https://github.com/wso2/identity-customer-data-directory/releases/tag/v1.0.0). Its Dockerfile builds for Linux `amd64`, runs CDD as UID `10001`, and uses `/app` as the CDD home.

Supply the configuration, TLS files, and secrets at runtime:

- Mount your `deployment.yaml` at `/app/repository/conf/deployment.yaml`. Set `addr.host` and `sync.addr.host` to `0.0.0.0`, so that both ports accept connections from outside the container.
- Mount the TLS files at `/etc/certs` and set `tls.cert_dir` to `/etc/certs`. Grant UID `10001` read access to the files. Include `trust_store.pem` when `tls.trust_store` names it and `client_trust_store.pem` when the sync listener requires a client certificate.
- Pass [secrets]({{base_path}}/deploy/customer-data-directory/security-guide/#secrets) as environment variables.
- Publish port 8900 through the public route. Expose port 8901 only through a private route that {{ product_name }} can reach.

The following example puts the public listener behind a reverse proxy on the Docker host. Set `CDD_SYNC_IP` to a private IP address on that host. Run these commands from the CDD source directory:

```bash
docker build --platform linux/amd64 -t cdd:local .

docker run -d --name cdd \
  -p 127.0.0.1:8900:8900 \
  -p "${CDD_SYNC_IP:?Set CDD_SYNC_IP}:8901:8901" \
  --mount type=bind,source=/opt/cdd/deployment.yaml,target=/app/repository/conf/deployment.yaml,readonly \
  --mount type=bind,source=/opt/cdd/certs,target=/etc/certs,readonly \
  --env-file /opt/cdd/cdd.env \
  cdd:local
```

Use the [health endpoints](#monitor) for probes. On Kubernetes, use HTTPS probes and set `terminationGracePeriodSeconds` higher than `shutdown.grace_period_seconds`.

## Monitor

Both listeners serve the health endpoints over HTTPS without an access token.

| Signal | Source |
| --- | --- |
| Liveness | `GET /cds/api/v1/health` |
| Database readiness | `GET /cds/api/v1/ready` |
| Configuration warnings | CDD startup logs and, for the pack, standard error from `cdd start`. |
| Logs | Application, access, and audit logs. Configure the output under `log.outputs` in `deployment.yaml`. |

With ActiveMQ, monitor broker connectivity in the logs. Readiness checks only the database. Track broker queue depth and database connection usage when sizing the deployment.

- If the broker is unreachable at startup, CDD logs `Failed to start the profile worker.` and exits.
- Alert on `activemq: connection lost` during operation. CDD retries the connection and logs `activemq: reconnected successfully` on recovery.

## Backup and recovery

| What | How |
| --- | --- |
| An external database | Its own backups, for example `pg_dump` or continuous archiving for PostgreSQL. |
| The embedded database | Stop CDD, then back up the file at `datasource.sqlite.path` (by default `repository/database/cds.db`) and any `-wal` file beside it. |
| `SERVICE_CREDENTIALS_ENCRYPTION_KEY` | In your secret manager, separately from the database backups. |
| `deployment.yaml`, `secrets.env` and the TLS material | With the rest of your configuration. |

Restore the database, configuration, and original encryption key before starting CDD.

## Production checklist

| Area | Check |
| --- | --- |
| {{ product_name }} | {% if is_version == "7.3.0" %}Updated to update level 27 or later, with{% else %}A release that includes the CDD integration, with{% endif %} the `[customer_data_service]` block in place. |
| Database | An external database with TLS and certificate verification. |
| Queue | ActiveMQ for more than one instance, on a private network, with TLS. |
| Sync endpoints | {{ product_name }} reaches a separate private sync listener with a generated sync password and a client certificate. |
| Public port | [Request and connection limits](#limit-public-requests) are in place at the gateway or ingress. |
| Certificates | Both services use deployment-specific key pairs and trust each other's certificates. The CDD trust stores have no default certificate. |
| Secrets | CDD reads secrets from the environment. Every instance uses the same encryption key, with a backup stored separately. |
| Hardening | The [security guidelines]({{base_path}}/deploy/customer-data-directory/security-guide/#security-guidelines) are applied. |
| Operations | Health checks, log collection and backups are in place. |
