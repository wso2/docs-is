{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}

# Manage profile attributes

Profile attributes control which fields can be stored on a profile and how they behave. Manage them from the **Customer Data** page in the Console, under **Profile Attributes**.

For a conceptual overview of attribute types, mutability, and merge strategies see [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes).

{% if product_name == "WSO2 Identity Server" %}
To use the API, [get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service profile schema attribute management API**. Each request on this page names the scope that it needs.
{% endif %}

---

## View profile attributes

{% set steps %}

1. From the Console, go to **Customer Data** and select **Profile Attributes**.
2. The list shows every attribute defined for your organization, each tagged with its scope.

![Profile Attribute View]({{base_path}}/assets/img/guides/customer-data/profile-attribute-view.png){: width="auto" style="display: block; margin: 0;"}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **List the attributes of every scope**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "application_data": {
                "e7eec862-7d14-4f08-9e3c-3567fc723f90": [
                  {
                    "attribute_id": "b954de91-a46b-41c9-85ed-a646f706ddec",
                    "attribute_name": "application_data.preferred_store",
                    "display_name": "Preferred Store",
                    "value_type": "string",
                    "merge_strategy": "overwrite",
                    "mutability": "readWrite",
                    "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90",
                    "origin": "OWNED"
                  }
                ]
              },
              "identity_attributes": [
                {
                  "attribute_id": "5fd4e75e-d38d-4d7c-9732-242315f3b6f9",
                  "attribute_name": "identity_attributes.emailaddress",
                  "display_name": "Email",
                  "value_type": "string",
                  "merge_strategy": "overwrite",
                  "mutability": "readWrite",
                  "origin": "OWNED"
                }
              ],
              "meta": {
                "created_at": { "mutability": "readOnly", "value_type": "date_time" },
                "location": { "mutability": "readOnly", "value_type": "string" },
                "updated_at": { "mutability": "readOnly", "value_type": "date_time" }
              },
              "profile_id": { "mutability": "immutable", "value_type": "string" },
              "traits": [
                {
                  "attribute_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
                  "attribute_name": "traits.interests",
                  "display_name": "Shopping Interests",
                  "value_type": "string",
                  "merge_strategy": "combine",
                  "mutability": "readWrite",
                  "multi_valued": true,
                  "origin": "OWNED"
                }
              ],
              "user_id": { "mutability": "writeOnce", "value_type": "string" }
            }
            ```

    The sample response is shortened to one attribute of each scope. Application data attributes are grouped by the ID of their application. `origin` is `OWNED` for an attribute of your organization, `SHARED` for one that a parent organization shares, and `INHERITED` for an identity attribute that a child organization inherits.

    **List the attributes of one scope**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            [
              {
                "attribute_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
                "attribute_name": "traits.interests",
                "display_name": "Shopping Interests",
                "value_type": "string",
                "merge_strategy": "combine",
                "mutability": "readWrite",
                "multi_valued": true,
                "origin": "OWNED"
              },
              {
                "attribute_id": "97f71322-403a-4ef5-b925-49e4dede6f79",
                "attribute_name": "traits.loyalty_tier",
                "display_name": "Loyalty Tier",
                "value_type": "string",
                "merge_strategy": "overwrite",
                "mutability": "readWrite",
                "canonical_values": [
                  { "value": "bronze", "label": "Bronze" },
                  { "value": "silver", "label": "Silver" },
                  { "value": "gold", "label": "Gold" }
                ],
                "origin": "OWNED"
              }
            ]
            ```

    The sample response is shortened to two traits. `<scope>` is `identity_attributes`, `traits`, or `application_data`. For `application_data`, the response groups the attributes by the ID of their application.

    **Get an attribute**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "attribute_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
              "attribute_name": "traits.interests",
              "scope": "traits",
              "display_name": "Shopping Interests",
              "value_type": "string",
              "merge_strategy": "combine",
              "mutability": "readWrite",
              "multi_valued": true
            }
            ```

    Each of these requests needs the `internal_cds_profile_schema_view` scope.
{% else %}
{{ steps }}
{% endif %}

Attributes sourced from {{ product_name }} claims appear in the **Identity Attributes** section and are managed by the system. They are read-only here, so you can't add, edit, or delete them from **Profile Attributes**.

---

## Add an attribute

{% set steps %}

1. Click **Add Profile Attribute**.
2. In the **General Details** step, fill in:
    - **Attribute** — select the scope, **Traits** or **Application Data**, and enter the name of the attribute (e.g. `preferred_language`). For **Application Data**, also select the application the attribute belongs to. The scope prefix is added automatically.
    - **Display Name** — optional, a human-readable name.
3. Click **Next** and, in the **Type & Configuration** step, fill in:
    - **Value Type** — the data type that the attribute holds. See [supported value types]({{base_path}}/guides/customer-data/concepts/profile-attributes#supported-value-types). For **Text**, you can define the allowed label-value pairs. For **Object**, select the **Sub-attributes** it holds.
    - **Mutability** — controls whether the attribute value can change once set.
    - **Allow Multiple Values for this attribute** — select this option if the attribute can have multiple values. Select it with the **Combine** merge strategy to keep the values of both profiles.
    - **Merge Strategy** — **Overwrite** or **Combine**. Determines how the values of the attribute from different profiles are merged when the profiles are unified. Choose **Combine** for attributes where both pre- and post-merge values should be kept (e.g. interest tags).
4. Click **Finish**.

![Scopes]({{base_path}}/assets/img/guides/customer-data/scopes.gif){: width="auto" style="display: block; margin: 0;"}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Add traits**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              {
                "attribute_name": "traits.<attribute_name>",
                "display_name": "<display_name>",
                "value_type": "<value_type>",
                "multi_valued": <true|false>,
                "merge_strategy": "<overwrite|combine>",
                "canonical_values": [
                  { "value": "<value>", "label": "<label>" }
                ]
              }
            ]'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              {
                "attribute_name": "traits.interests",
                "display_name": "Interests",
                "value_type": "string",
                "multi_valued": true,
                "merge_strategy": "combine"
              },
              {
                "attribute_name": "traits.loyalty_tier",
                "display_name": "Loyalty Tier",
                "value_type": "string",
                "merge_strategy": "overwrite",
                "canonical_values": [
                  { "value": "bronze", "label": "Bronze" },
                  { "value": "silver", "label": "Silver" },
                  { "value": "gold", "label": "Gold" }
                ]
              }
            ]'
            ```

        === "Sample response"

            ```json
            [
              {
                "attribute_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
                "attribute_name": "traits.interests",
                "display_name": "Interests",
                "value_type": "string",
                "merge_strategy": "combine",
                "mutability": "readWrite",
                "multi_valued": true
              },
              {
                "attribute_id": "97f71322-403a-4ef5-b925-49e4dede6f79",
                "attribute_name": "traits.loyalty_tier",
                "display_name": "Loyalty Tier",
                "value_type": "string",
                "merge_strategy": "overwrite",
                "mutability": "readWrite",
                "canonical_values": [
                  { "value": "bronze", "label": "Bronze" },
                  { "value": "silver", "label": "Silver" },
                  { "value": "gold", "label": "Gold" }
                ]
              }
            ]
            ```

    **Add an application data attribute**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/application_data' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              {
                "attribute_name": "application_data.<attribute_name>",
                "display_name": "<display_name>",
                "value_type": "<value_type>",
                "merge_strategy": "<overwrite|combine>",
                "application_identifier": "<application_id>"
              }
            ]'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/application_data' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              {
                "attribute_name": "application_data.preferred_store",
                "display_name": "Preferred Store",
                "value_type": "string",
                "merge_strategy": "overwrite",
                "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90"
              }
            ]'
            ```

        === "Sample response"

            ```json
            [
              {
                "attribute_id": "b954de91-a46b-41c9-85ed-a646f706ddec",
                "attribute_name": "application_data.preferred_store",
                "display_name": "Preferred Store",
                "value_type": "string",
                "merge_strategy": "overwrite",
                "mutability": "readWrite",
                "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90"
              }
            ]
            ```

    The body is an array, so one request can add several attributes. A successful request returns `201` with the attributes that were added. `mutability` defaults to `readWrite`. The request needs the `internal_cds_profile_schema_create` scope.

    Set `application_identifier` to the ID of the application in {{ product_name }}, the `id` that the [applications API]({{base_path}}/apis/application-rest-api/) returns. When `application_identifier_type` in `<CDD_HOME>/repository/conf/deployment.yaml` is `client_id`, use the OAuth client ID instead. An identifier that matches no application returns a `400` with the `CDS-13005` error code.

    `attribute_name` can be up to 255 characters long, with at most four levels below the scope, such as `traits.a.b.c.d`. `display_name` can be up to 50 characters of letters, digits, spaces, and `.`, `-`, `_`, `+`. Without a `display_name`, one is generated from the attribute name. An attribute name that already exists returns a `409` with the `CDS-13003` error code.
{% else %}
{{ steps }}
{% endif %}

---

## Edit an attribute

{% set steps %}

1. Click the edit icon of the attribute in the list.
2. Update the fields you want to change.
3. Click **Update**.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "attribute_name": "<attribute_name>",
              "value_type": "<value_type>",
              "merge_strategy": "<overwrite|combine>",
              "mutability": "<mutability>",
              "display_name": "<display_name>"
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/02f499c9-e65e-420d-b30c-a2f1c64a55f4' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "attribute_name": "traits.interests",
              "value_type": "string",
              "merge_strategy": "combine",
              "mutability": "readWrite",
              "display_name": "Shopping Interests"
            }'
            ```

        === "Sample response"

            ```json
            {
              "attribute_id": "02f499c9-e65e-420d-b30c-a2f1c64a55f4",
              "attribute_name": "traits.interests",
              "scope": "traits",
              "display_name": "Shopping Interests",
              "value_type": "string",
              "merge_strategy": "combine",
              "mutability": "readWrite",
              "multi_valued": true
            }
            ```

    The body must always include `attribute_name`, `value_type`, `merge_strategy`, and `mutability`. Send their current values for the ones you don't change. Without them, the API returns a `400` with the `CDS-13002` error code. Other fields that you leave out, such as `display_name` and `multi_valued`, keep their values. Take the `attribute_id` from the list of attributes. The request needs the `internal_cds_profile_schema_update` scope.
{% else %}
{{ steps }}
{% endif %}

Attributes synced from {{ product_name }} cannot be edited from here — change the corresponding claim in {{ product_name }} and the attribute set will reflect it automatically.

---

## Delete an attribute

{% set steps %}

1. Click the delete icon of the attribute in the list.
2. Confirm the deletion.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/<scope>/<attribute_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/577e7986-6a8b-4ad7-a597-ceb34352c75c' \
            -H 'Authorization: Bearer <access_token>'
            ```

    A successful request returns `204` with no body. A sub-attribute cannot be deleted while it is part of a complex attribute. The request needs the `internal_cds_profile_schema_delete` scope.
{% else %}
{{ steps }}
{% endif %}

!!! warning
    Deleting an attribute also deletes the [unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules) that match on it.

The attribute leaves the profile schema right away. The values that profiles hold for the attribute are then removed in the background, including in child organizations that the attribute was shared with. In an organization with many profiles, the removal can take minutes. Until the removal completes:

- Profiles don't show the values, and a search on the attribute returns no profiles.
- You can't create an attribute with an existing name or rename another attribute to it.

---

## What happens when you change `merge_strategy`

`merge_strategy` is applied on **future** unification runs only. Existing master profiles are not re-merged when you change the strategy.

If you switch a single-valued attribute to `combine`, also select **Allow Multiple Values for this attribute** to keep the values of both profiles. Without it, a single-valued **Object** attribute merges the sub-attribute values of both profiles into one object. Any other single-valued attribute takes the incoming value, as with `overwrite`.

---

## Related

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) — concepts and field reference.
- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) — rules match on the attributes defined here.
{% endif %}
