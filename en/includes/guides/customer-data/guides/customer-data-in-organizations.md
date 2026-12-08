{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Customer data in organizations

With [organizations]({{base_path}}/guides/organization-management/), a root organization serves business customers or partners through child organizations. The Customer Data Directory (CDD) gives each child organization its own profiles. The root organization decides which child organizations use CDD and which profile attributes and unification rules they work with.

## Before you begin

{% if product_name == "WSO2 Identity Server" %}

- The CDD deployment has organization support turned on. The shipped `<CDD_HOME>/repository/conf/deployment.yaml` turns it on with the following setting:

    ```yaml
    organization_management:
      enabled: true
    ```

{% endif %}

- CDD is [enabled]({{base_path}}/guides/customer-data/enable-customer-data-directory) in the root organization.

## What a child organization inherits

A child organization keeps its own profiles and review tasks. Everything else comes from the root organization, and is read-only in the child organization.

| | In a child organization |
| --- | --- |
| Profiles | Its own. A child organization's profiles are unified only with each other, never with the profiles of the root organization or of another child organization. |
| Review tasks | Its own. An administrator of the child organization reviews its matches. |
| Enablement | Follows the root organization. CDD is on in a child organization when the root organization has it on and the [organization access](#choose-the-child-organizations-that-use-cdd) includes the child organization. |
| Identity attributes | Inherited from the root organization, as child organizations inherit its attributes in {{ product_name }}. They stay in sync through the root organization. |
| Traits and application data attributes | Only those the root organization [shares](#share-profile-attributes) with it. |
| Unification rules | Only those the root organization [shares](#share-unification-rules) with it. |
| Matching confidence | The [matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) settings of the root organization, including automatic unification. |
| Temporary profiles | Kept and cleaned up on the schedule of the root organization. |
| Consent categories | Those of the root organization. |
| Allowed origins | Those of the root organization. Its requests arrive under the path of the root organization. |

A child organization that is disabled or deleted in {{ product_name }} can no longer use CDD.

## Set up organizations

The root organization sets up its child organizations in the {{ product_name }} Console{% if product_name == "WSO2 Identity Server" %}, or through the [CDD API]({{base_path}}/apis/customer-data-directory-rest-api/) with an [access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) of the root organization. The token's M2M application must be authorized for the **Customer Data Service organization management API**. To share attributes and rules, it also needs the **Customer Data Service profile schema attribute management API** and the **Customer Data Service profile unification rule management API**. Each request names the scope that it needs{% endif %}.

### Sync the organization tree

CDD keeps its own copy of the organization tree, and needs it before you choose the child organizations that use CDD. Sync it once. After the first sync, {{ product_name }} sends CDD every child organization that is created, updated or deleted, so the tree stays current without another sync.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Organization Access Settings**.
2. Select **Sync organizations**.

The sync runs in the background. When it completes, the page shows the organization access.

![Sync organizations]({{base_path}}/assets/img/guides/customer-data/organization-sync.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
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
{% else %}
{{ steps }}
{% endif %}

{% if product_name == "WSO2 Identity Server" %}
If CDD was unreachable while organizations changed, sync again with the API.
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
{% if product_name == "WSO2 Identity Server" %}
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
{% else %}
{{ steps }}
{% endif %}

### Share profile attributes

Share each trait or application data attribute that child organizations need. Identity attributes are not shared: child organizations inherit them.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Profile Attributes**.
2. Select a trait or an application data attribute, and open its **Sharing** tab.
3. Select how the attribute is shared:
    - **Do not share the attribute with any organization**
    - **Share the attribute with all organizations**: every child organization, including those created later.
    - **Share the attribute with selected organizations**: select the child organizations as you do for the [organization access](#choose-the-child-organizations-that-use-cdd). **Share with its existing and future child organizations** also shares it with the organizations below.
4. Select **Save**.

![Share a profile attribute]({{base_path}}/assets/img/guides/customer-data/share-profile-attribute.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Share an attribute**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>/sharing-policies' \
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
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4/sharing-policies' \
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
              "id": "3779aea1-2557-4c6c-88af-a35ba3f3ca1b",
              "resource_type": "SCHEMA_ATTRIBUTE",
              "resource_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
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

    `child_orgs` takes the same values as for the [organization access](#choose-the-child-organizations-that-use-cdd). A successful request returns `201` with the sharing policy.

    **View the sharing policies of an attribute**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>/sharing-policies' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4/sharing-policies' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "total_results": 1,
              "policies": [
                {
                  "id": "3779aea1-2557-4c6c-88af-a35ba3f3ca1b",
                  "resource_type": "SCHEMA_ATTRIBUTE",
                  "resource_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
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

    To get one policy, call `GET /profile-schema/<scope>/<attribute_id>/sharing-policies/<policy_id>`.

    **Change how an attribute is shared**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>/sharing-policies/<policy_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "child_orgs": { "mode": "<all|selected>" } }'
            ```

        === "Sample request"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4/sharing-policies/3779aea1-2557-4c6c-88af-a35ba3f3ca1b' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "child_orgs": { "mode": "all" } }'
            ```

        === "Sample response"

            ```json
            {
              "id": "3779aea1-2557-4c6c-88af-a35ba3f3ca1b",
              "resource_type": "SCHEMA_ATTRIBUTE",
              "resource_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
              "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "child_orgs": {
                "mode": "all"
              }
            }
            ```

    Sharing and changing how an attribute is shared need the `internal_cds_profile_schema_share_update` scope. Reading the policies of an attribute needs `internal_cds_profile_schema_share_view`.
{% else %}
{{ steps }}
{% endif %}

- A complex attribute is shared with its sub-attributes, which cannot be shared alone.
- A child organization sees a shared attribute only while the organization access includes it.

### Share unification rules

Share each rule that child organizations should unify their profiles with.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Unification Rules**.
2. Select a rule, and open its **Sharing** tab.
3. Select how the rule is shared, the same way as for a [profile attribute](#share-profile-attributes).
4. Select **Save**.

![Share a unification rule]({{base_path}}/assets/img/guides/customer-data/share-unification-rule.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Share a rule**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>/sharing-policies' \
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
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f/sharing-policies' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "child_orgs": { "mode": "all" } }'
            ```

        === "Sample response"

            ```json
            {
              "id": "fe45b164-a80d-4db1-8b28-64c33953c163",
              "resource_type": "UNIFICATION_RULE",
              "resource_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "child_orgs": {
                "mode": "all"
              }
            }
            ```

    **Change how a rule is shared**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>/sharing-policies/<policy_id>' \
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
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f/sharing-policies/fe45b164-a80d-4db1-8b28-64c33953c163' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  { "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9", "reach": "org" }
                ]
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "id": "fe45b164-a80d-4db1-8b28-64c33953c163",
              "resource_type": "UNIFICATION_RULE",
              "resource_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "owning_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "initiating_org_id": "10084a8d-113f-4211-a0d5-efe36b082211",
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  {
                    "org_id": "80cacd0e-69b0-42ea-8910-86d480d4caa9",
                    "reach": "org"
                  }
                ]
              }
            }
            ```

    To list the sharing policies of a rule, call `GET /unification-rules/<rule_id>/sharing-policies`, and to get one, `GET /unification-rules/<rule_id>/sharing-policies/<policy_id>`. They return the same shapes as for an attribute. Sharing and changing how a rule is shared need the `internal_cds_unification_rule_share_update` scope. Reading the policies of a rule needs `internal_cds_unification_rule_share_view`.
{% else %}
{{ steps }}
{% endif %}

A shared rule becomes active in a child organization only when the child organization sees its attribute. A rule on an identity attribute is always active, because child organizations inherit identity attributes. A rule on a trait or on application data stays inactive until you share that attribute with the same child organizations. Until then, the rule does not run in the child organization and does not appear in its list of unification rules. After you share the attribute, the rule appears there labelled **Shared**.

In a child organization, shared rules keep the order the root organization gave them.

### Stop sharing

In the **Sharing** tab of the attribute or rule, select **Do not share the attribute with any organization** or **Do not share the rule with any organization**. Then select **Save**.{% if product_name == "WSO2 Identity Server" %} With the API, delete the sharing policy.

!!! abstract ""

    === "Request format (attribute)"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>/sharing-policies/<policy_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request (attribute)"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4/sharing-policies/3779aea1-2557-4c6c-88af-a35ba3f3ca1b' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Request format (rule)"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>/sharing-policies/<policy_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request (rule)"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f/sharing-policies/fe45b164-a80d-4db1-8b28-64c33953c163' \
        -H 'Authorization: Bearer <access_token>'
        ```

A successful request returns `204` with no body. Deleting a sharing policy of an attribute needs the `internal_cds_profile_schema_share_update` scope, and of a rule `internal_cds_unification_rule_share_update`.
{% endif %}

Child organizations stop seeing the attribute or rule straight away. Profiles already unified in a child organization stay unified.

## Use CDD in a child organization

Administrators of a child organization [switch to it]({{base_path}}/guides/organization-management/manage-organizations/#switch-to-an-organization) in the Console and go to **Customer Data**. They manage its profiles and review tasks there. Shared profile attributes and unification rules are labelled **Shared**, and identity attributes **Inherited**. They cannot change them.

Applications and administrators of a child organization call CDD under the path of the child organization inside the root organization:

```text
{{content.cds.baseUrl}}/o/<organization_id>/cds/api/v1
```

They use an access token issued for the child organization. See [Get an access token for a child organization](#get-an-access-token-for-a-child-organization). Each operation needs the `internal_org_cds_*` scope that matches it:

| Scope | Allows |
| --- | --- |
| `internal_org_cds_profile_view`, `internal_org_cds_profile_create`, `internal_org_cds_profile_update`, `internal_org_cds_profile_delete` | Reading and managing the child organization's profiles. |
| `internal_org_cds_profile_link` | Linking an anonymous profile to a user. |
| `internal_org_cds_profile_consent_view`, `internal_org_cds_profile_consent_update` | Reading and updating the consents of the child organization's profiles. |
| `internal_org_cds_identity_resolution_view`, `internal_org_cds_identity_resolution_update` | Listing and deciding on review tasks. |
| `internal_org_cds_profile_schema_view` | Reading the profile attributes it inherits and is shared. |
| `internal_org_cds_unification_rule_view` | Reading the rules shared with it. |
| `internal_org_cds_admin_config_view` | Reading the settings it takes from the root organization. |
| `internal_org_cds_consent_category_view` | Reading consent categories. |

A child organization cannot change settings, create or change profile attributes and unification rules, or share anything.

### Get an access token for a child organization

A token for a child organization has the same requirements as a token for the root organization: it must be a JWT, and its audience must include `iam-cds`. See [Get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token). The backend gets the token through the M2M application of the root organization, and exchanges it for a token of the child organization with the [organization switch grant]({{base_path}}/references/grant-types/#organization-switch-grant).

1. In the root organization, [set up the M2M application]({{base_path}}/guides/customer-data/use-cases/#set-up-the-application) to issue JWT access tokens with the `iam-cds` audience.
2. [Share the application]({{base_path}}/guides/organization-management/share-applications/) with the child organizations. The **Organization Switch** grant type is shown only after you share the application.
3. In the **Protocol** tab of the application, add **Organization Switch** to **Allowed grant types**, and click **Update**.
4. In the **API Authorization** tab, authorize the Customer Data Service API resources of organizations, whose names end with **(organization)**, for the `internal_org_cds_*` scopes that your backend needs. For example, authorize the **Customer Data Service profile management API (organization)** for `internal_org_cds_profile_view`.
5. Get a token of the root organization with the client credentials grant. Request the `internal_org_cds_*` scopes that your backend needs.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic <base64(client_id:client_secret)>' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=client_credentials' \
            -d 'scope=<space_separated_scopes>'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=client_credentials' \
            -d 'scope=internal_org_cds_profile_view internal_org_cds_profile_create'
            ```

        === "Sample response"

            ```json
            {
              "access_token": "<JWT access token of the root organization>",
              "scope": "internal_org_cds_profile_create internal_org_cds_profile_view",
              "token_type": "Bearer",
              "expires_in": 3600
            }
            ```

6. Exchange the token for a token of the child organization. Send the ID of the child organization in `switching_organization`, and the same scopes.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic <base64(client_id:client_secret)>' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=organization_switch' \
            -d 'token=<access_token_of_the_root_organization>' \
            -d 'switching_organization=<organization_id>' \
            -d 'scope=<space_separated_scopes>'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=organization_switch' \
            -d 'token=<access_token_of_the_root_organization>' \
            -d 'switching_organization=80cacd0e-69b0-42ea-8910-86d480d4caa9' \
            -d 'scope=internal_org_cds_profile_view internal_org_cds_profile_create'
            ```

        === "Sample response"

            ```json
            {
              "access_token": "<JWT access token of the child organization>",
              "scope": "internal_org_cds_profile_create internal_org_cds_profile_view",
              "token_type": "Bearer",
              "expires_in": 3600
            }
            ```

    The new token is a JWT with the `iam-cds` audience, and its `org_id` claim holds the ID of the child organization.

7. Call the {{ cd_name }} under the path of the child organization with the new token.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/o/<organization_id>/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token_of_the_child_organization>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/o/80cacd0e-69b0-42ea-8910-86d480d4caa9/cds/api/v1/profiles/26e8de7a-7766-47af-a21c-6e15f03316ee' \
            -H 'Authorization: Bearer <access_token_of_the_child_organization>'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "26e8de7a-7766-47af-a21c-6e15f03316ee",
              "meta": {
                "created_at": "2026-12-07T17:20:24.231728Z",
                "updated_at": "2026-12-07T17:20:24.231728Z",
                "location": "{{content.cds.baseUrl}}/o/80cacd0e-69b0-42ea-8910-86d480d4caa9/cds/api/v1/profiles/26e8de7a-7766-47af-a21c-6e15f03316ee"
              }
            }
            ```

A token works only under the path of the organization that {{ product_name }} issued it for. A token of the root organization gets `401` with the `CDS-10002` error code under the path of a child organization. A token of a child organization gets the same response under the path of the root organization.

## Related

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules)
- [Organization management]({{base_path}}/guides/organization-management/)

{% endif %}
