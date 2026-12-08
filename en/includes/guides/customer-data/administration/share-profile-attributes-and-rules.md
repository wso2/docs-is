{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Share profile attributes and unification rules

Share profile attributes and unification rules from the root organization with the child organizations that need them. Share definitions, not profile data. For inheritance and isolation, see [Organizations]({{base_path}}/guides/customer-data/concepts/organizations/).

## Before you begin

- [Configure CDD access for the child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/).
- Define the [profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes/) and [unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/) in the root organization.
- For API calls, [get a root-organization access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token). Authorize the **Customer Data Service profile schema attribute management API** and the **Customer Data Service profile unification rule management API** for the scopes named below. Child organizations cannot share configuration.

The `child_orgs` values are the same as those used for [organization access]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#choose-the-child-organizations-that-use-cdd).

## Share profile attributes

Share each trait or application data attribute that child organizations need. Identity attributes are not shared: child organizations inherit them.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Profile Attributes**.
2. Select a trait or an application data attribute, and open its **Sharing** tab.
3. Select how the attribute is shared:
    - **Do not share the attribute with any organization**
    - **Share the attribute with all organizations**: every child organization, including those created later.
    - **Share the attribute with selected organizations**: select the child organizations as you do for the [organization access]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#choose-the-child-organizations-that-use-cdd). **Share with its existing and future child organizations** also shares it with the organizations below.
4. Select **Save**.

![Share a profile attribute]({{base_path}}/assets/img/guides/customer-data/share-profile-attribute.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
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

    `child_orgs` takes the same values as for the [organization access]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#choose-the-child-organizations-that-use-cdd). A successful request returns `201` with the sharing policy.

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

    For `selected` mode, include at least one organization in `orgs`. For `all` mode, omit `orgs` or send an empty list.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>/sharing-policies/<policy_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "child_orgs": {
                "mode": "selected",
                "orgs": [
                  { "org_id": "<organization_id>", "reach": "<org|subtree>" }
                ]
              }
            }'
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

- A complex attribute is shared with its sub-attributes, which cannot be shared alone.
- A child organization sees a shared attribute only while the organization access includes it.

## Share unification rules

Share each rule that child organizations should unify their profiles with.

{% set steps %}

1. On the Console, go to **Customer Data** and select **Unification Rules**.
2. Select a rule, and open its **Sharing** tab.
3. Select how the rule is shared, the same way as for a [profile attribute](#share-profile-attributes).
4. Select **Save**.

![Share a unification rule]({{base_path}}/assets/img/guides/customer-data/share-unification-rule.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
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

A shared rule is available in a child organization only when the child organization sees its attribute. A rule on an identity attribute is available without attribute sharing, because child organizations inherit identity attributes. A rule on a trait is unavailable until you share that attribute with the same child organizations. Until then, the rule does not run in the child organization and does not appear in its list of unification rules. After you share the attribute, the rule appears there labelled **Shared**.

The rule must also be enabled in the root organization to run. In a child organization, shared rules keep the order the root organization gave them.

## Stop sharing

In the **Sharing** tab of the attribute or rule, select **Do not share the attribute with any organization** or **Do not share the rule with any organization**. Then select **Save**. With the API, delete the sharing policy.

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

Child organizations stop seeing the attribute or rule straight away. Profiles already unified in a child organization stay unified.

## Related

- [Organizations]({{base_path}}/guides/customer-data/concepts/organizations/)
- [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/)

{% endif %}
