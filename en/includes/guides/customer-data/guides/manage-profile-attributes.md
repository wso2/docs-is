{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}

# Manage profile attributes

Profile attributes control which fields can be stored on a profile and how they behave. Manage them from the **Customer Data** page in the Console, under **Profile Attributes**.

For a conceptual overview of attribute types, mutability, and merge strategies see [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes).

---

## View profile attributes

{% set steps %}

1. From the Console, go to **Customer Data** and select **Profile Attributes**.
2. The list shows every attribute defined for your organization, each tagged with its scope.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl '{{content.cds.baseUrl}}/cds/api/v1/profile-schema' \
      -H 'Authorization: Bearer <access_token>'
    ```

    The response holds the attributes of every scope. To get the attributes of one scope, call `GET /profile-schema/<scope>`, for example `/profile-schema/traits`. The request needs the `internal_cds_profile_schema_view` scope.
{% else %}
{{ steps }}
{% endif %}

Attributes sourced from {{ product_name }} claims appear in the **Identity Attributes** section and are managed by the system. They are read-only here. You can't add, edit, or delete identity attributes from **Profile Attributes**.{% if product_name == "WSO2 Identity Server" %} The API returns a `400` with the `CDS-13006` error code when you try to create or update one.{% endif %}

![Profile Attribute View]({{base_path}}/assets/img/guides/customer-data/profile-attribute-view.png){: width="auto" style="display: block; margin: 0;"}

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

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '[
        {
          "attribute_name": "traits.interests",
          "display_name": "Interests",
          "value_type": "string",
          "multi_valued": true,
          "merge_strategy": "combine"
        }
      ]'
    ```

    The body is an array, so one request can add several attributes. For an application data attribute, post to `/profile-schema/application_data` and set `application_identifier` to the application. `mutability` defaults to `readWrite`. The request needs the `internal_cds_profile_schema_create` scope.

    `attribute_name` can be up to 255 characters long, with at most four levels below the scope, such as `traits.a.b.c.d`. `display_name` can be up to 50 characters of letters, digits, spaces, and `.`, `-`, `_`, `+`. Without a `display_name`, one is generated from the attribute name. An attribute name that already exists returns a `409` with the `CDS-13003` error code.
{% else %}
{{ steps }}
{% endif %}

![Scopes]({{base_path}}/assets/img/guides/customer-data/scopes.gif){: width="auto" style="display: block; margin: 0;"}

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

    ```bash
    curl -X PUT '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/<attribute_id>' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{
        "attribute_name": "traits.interests",
        "value_type": "string",
        "merge_strategy": "combine",
        "mutability": "readWrite",
        "display_name": "Customer interests"
      }'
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

    ```bash
    curl -X DELETE '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits/<attribute_id>' \
      -H 'Authorization: Bearer <access_token>'
    ```

    A sub-attribute cannot be deleted while it is part of a complex attribute. The request needs the `internal_cds_profile_schema_delete` scope.
{% else %}
{{ steps }}
{% endif %}

!!! warning
    Deleting an attribute also deletes the [unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules) that match on it.

The attribute leaves the profile schema right away. The values that profiles hold for the attribute are then removed in the background, including in child organizations that the attribute was shared with. In an organization with many profiles, the removal can take minutes. Until the removal completes:

- Profiles don't show the values, and a search on the attribute returns no profiles.
- You can't create an attribute with the same name, or rename another attribute to that name.{% if product_name == "WSO2 Identity Server" %} The API returns a `409` with the `CDS-13007` error code.{% endif %}

---

## What happens when you change `merge_strategy`

`merge_strategy` is applied on **future** unification runs only. Existing master profiles are not re-merged when you change the strategy.

If you switch a single-valued attribute to `combine`, also select **Allow Multiple Values for this attribute** to keep the values of both profiles. Without it, a single-valued **Object** attribute merges the sub-attribute values of both profiles into one object. Any other single-valued attribute takes the incoming value, as with `overwrite`.

---

## Related

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) — concepts and field reference.
- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) — rules match on the attributes defined here.
{% endif %}
