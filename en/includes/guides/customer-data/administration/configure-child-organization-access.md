{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

<span id="set-up-child-organizations"></span>
<span id="customer-data-in-organizations"></span>

# Configure CDD access for child organizations

With [organizations]({{base_path}}/guides/organization-management/), a root organization serves business customers or partners through child organizations. The Customer Data Directory (CDD) gives each child organization its own profiles. The root organization decides which child organizations use CDD and which profile attributes and unification rules they work with. For what a child organization inherits and how its data is kept apart, see [Organizations]({{base_path}}/guides/customer-data/concepts/organizations).

## Before you begin

{% if product_name == "WSO2 Identity Server" %}

- The CDD deployment has organization support turned on. The shipped `<CDD_HOME>/repository/conf/deployment.yaml` turns it on with the following setting:

    ```yaml
    organization_management:
      enabled: true
    ```

{% endif %}

- CDD is [enabled]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory) in the root organization.

## Set up organizations

The root organization sets up its child organizations in the {{ product_name }} Console, or through the [CDD API]({{base_path}}/apis/customer-data-directory-rest-api/) with an [access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token) of the root organization. The token's M2M application must be authorized for the **Customer Data Service organization management API**. To share attributes and rules, it also needs the **Customer Data Service profile schema attribute management API** and the **Customer Data Service profile unification rule management API**. Each request names the scope that it needs.

### Sync the organization tree

CDD keeps its own copy of the organization tree, and needs it before you choose the child organizations that use CDD. Sync it once. After the first sync, {{ product_name }} sends CDD every child organization that is created, updated or deleted, so the tree normally stays current without another sync.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Organization Access Settings**.
2. Select **Sync organizations**.

The sync runs in the background. When it completes, the page shows the organization access.

![Sync organizations]({{base_path}}/assets/img/guides/customer-data/organization-sync.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Start the sync**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/sync' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/sync' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "state": "SYNCING",
              "started_at": "2026-12-07T17:19:53.426653Z",
              "last_synced_at": "2026-12-07T09:29:48.918365Z"
            }
            ```

    The request returns `202` and the sync runs in the background. While a sync is running, another sync request returns `409`.

    **Check the sync**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/sync-status' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/sync-status' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "state": "SYNCED",
              "started_at": "2026-12-07T17:19:53.426653Z",
              "finished_at": "2026-12-07T17:19:53.462364Z",
              "last_synced_at": "2026-12-07T17:19:53.462364Z"
            }
            ```

    The sync needs the `internal_cds_organization_update` scope, and the status `internal_cds_organization_view`.

{% if product_name == "WSO2 Identity Server" %}
If CDD was unreachable while organizations changed, those changes aren't synced. Sync the organization tree again with the API. See [Data sync with {{ product_name }}]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).
{% endif %}

### Choose the child organizations that use CDD

The organization access lists the child organizations that can use CDD. Until you set it, only the root organization uses CDD.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Organization Access Settings**.
2. Select who can use CDD besides the root organization:
    - **Do not allow other organizations to use Customer Data Directory**
    - **Allow all organizations to use Customer Data Directory**: every child organization, including those created later.
    - **Allow selected organizations to use Customer Data Directory**
3. If you allow selected organizations, select the checkbox of each child organization in the list. Select an organization to see its settings:
    - With **Allow its existing and future child organizations** selected, which is the default, the organizations below it can use CDD too, including those created later.
    - Clear it to allow the organization only.
4. Select **Save**.

![Organization access]({{base_path}}/assets/img/guides/customer-data/organization-access.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Create the organization access policy**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "<all|selected>",
                "orgs": [
                  { "org_id": "<organization_id>", "reach": "<org|subtree>" }
                ]
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  { "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9", "reach": "subtree" }
                ]
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "id": "68ab8cef-7abb-481c-ad6b-2d3ea8f6b004",
              "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  {
                    "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9",
                    "reach": "subtree"
                  }
                ]
              }
            }
            ```

    A successful request returns `201` with the policy. Keep its `id` to change or remove the policy later.

    `child_orgs` decides which child organizations a policy reaches. Organization access, attribute sharing and rule sharing all use it.

    | `mode` | `reach` | Reaches |
    | --- | --- | --- |
    | `all` | | Every child organization, including those created later. Leave `orgs` out. |
    | `selected` | `org` | The listed organization only. |
    | `selected` | `subtree` | The listed organization and every organization below it, including those created later. |

    A listed organization must be an active, direct child of the root organization. Until the first [sync of the organization tree](#sync-the-organization-tree) completes, creating or changing the policy returns `400`. The root organization has at most one organization access policy, so a second `POST` returns `409` with the `CDS-17008` error code.

    **View the organization access policy**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "total_results": 1,
              "policies": [
                {
                  "id": "68ab8cef-7abb-481c-ad6b-2d3ea8f6b004",
                  "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
                  "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
                  "child_orgs": {
                    "mode": "selected",
                    "orgs": [
                      {
                        "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9",
                        "reach": "subtree"
                      }
                    ]
                  }
                }
              ]
            }
            ```

    To get one policy, call `GET /organizations/access-policies/<policy_id>`. It returns the policy object on its own. Reading the policy needs the `internal_cds_organization_view` scope.

    **Change the organization access policy**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies/<policy_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "<all|selected>",
                "orgs": [
                  { "org_id": "<organization_id>", "reach": "<org|subtree>" }
                ]
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies/68ab8cef-7abb-481c-ad6b-2d3ea8f6b004' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  { "org_id": "8f8c17c7-2b12-4e26-a8b1-947dffddad1d", "reach": "org" },
                  { "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9", "reach": "subtree" }
                ]
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "id": "68ab8cef-7abb-481c-ad6b-2d3ea8f6b004",
              "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  {
                    "org_id": "8f8c17c7-2b12-4e26-a8b1-947dffddad1d",
                    "reach": "org"
                  },
                  {
                    "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9",
                    "reach": "subtree"
                  }
                ]
              }
            }
            ```

    The body replaces the whole policy, so list every organization that keeps access.

    **Remove the organization access policy**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies/<policy_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/organizations/access-policies/ed050530-7005-4407-85c4-e559bd7e842b' \
            -H 'Authorization: Bearer <access_token>'
            ```

    A successful request returns `204` with no body. Without the policy, only the root organization uses CDD. Creating, changing, and removing the policy need the `internal_cds_organization_update` scope.

## Share profile configuration

Share attributes and rules after configuring organization access. See [Share profile attributes and unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/).

- <span id="share-profile-attributes"></span>[Share profile attributes]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/#share-profile-attributes)
- <span id="share-unification-rules"></span>[Share unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/#share-unification-rules)
- <span id="stop-sharing"></span>[Stop sharing]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/#stop-sharing)

## Use CDD in a child organization

Administrators of a child organization [switch to it]({{base_path}}/guides/organization-management/manage-organizations/#switch-to-an-organization) in the Console and go to **Customer Data**. They manage its profiles and review tasks there. Shared profile attributes and unification rules are labelled **Shared**, and identity attributes **Inherited**. They cannot change them.

Applications and administrators of a child organization call CDD under the path of the child organization inside the root organization:

```text
{{content.cds.baseUrl}}/o/<organization_id>/cds/api/v1
```

They use an access token issued for the child organization, with the `internal_org_cds_*` scopes that their operations need. See [Get an access token for a child organization]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token-for-a-child-organization).

## Related

- <span id="what-a-child-organization-inherits"></span>[What a child organization inherits]({{base_path}}/guides/customer-data/concepts/organizations/#what-a-child-organization-inherits)
- <span id="get-an-access-token-for-a-child-organization"></span>[Get an access token for a child organization]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token-for-a-child-organization)

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification)
- [Organization management]({{base_path}}/guides/organization-management/)

{% endif %}
