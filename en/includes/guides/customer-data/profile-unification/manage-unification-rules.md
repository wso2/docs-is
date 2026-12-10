{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Manage unification rules

Unification rules tell the {{ cd_name }} when two profiles should be recognized as the same person and merged. Manage them from the **Customer Data** page in the Console, under **Unification Rules**.

For a conceptual overview see [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification).

To use the API, [get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service profile unification rule management API**. Each request on this page names the scope that it needs.

---

## View unification rules

{% set steps %}

1. From the Console, go to **Customer Data** and select **Unification Rules**.
2. The list shows every rule defined for your organization, ordered by priority, lowest number first. In a child organization, the list holds the rules that the root organization shares, in the root organization's order.

    ![Unification Rules list with priority arrows, enable toggles, and edit and delete icons]({{base_path}}/assets/img/guides/customer-data/unification-rules-list.png){: width="800" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **List the rules**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            [
              {
                "rule_id": "45d7538b-655e-446e-9f08-8091c4beee77",
                "rule_name": "Email exact",
                "property_name": "identity_attributes.emailaddress",
                "priority": 1,
                "is_active": true,
                "attribute_type": "EMAIL",
                "unification_method": "deterministic",
                "origin": "OWNED"
              },
              {
                "rule_id": "e0b2c8f3-a873-4a6e-a6d6-d9428902a39c",
                "rule_name": "Name tolerant",
                "property_name": "identity_attributes.displayName",
                "priority": 2,
                "is_active": true,
                "attribute_type": "NAME",
                "unification_method": "fuzzy",
                "origin": "OWNED"
              },
              {
                "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
                "rule_name": "Mobile number",
                "property_name": "identity_attributes.mobile",
                "priority": 6,
                "is_active": true,
                "attribute_type": "PHONE",
                "unification_method": "deterministic",
                "origin": "OWNED"
              }
            ]
            ```

    The response is an array of the rules, lowest priority number first. The sample response is shortened to three rules. In a child organization, it holds the rules that the root organization shares, with `origin` set to `SHARED`.

    **Get a rule**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "priority": 6,
              "is_active": true,
              "attribute_type": "PHONE",
              "unification_method": "deterministic"
            }
            ```

    **List the attribute kinds and match methods**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/options' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/options' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "attribute_types": [
                {
                  "value": "PHONE",
                  "label": "Phone Number",
                  "allowed_methods": [
                    { "value": "deterministic", "label": "Deterministic (Exact)" },
                    { "value": "fuzzy", "label": "Fuzzy (Format tolerant)" }
                  ]
                },
                {
                  "value": "UNIQUE_ID",
                  "label": "Unique Identifier",
                  "allowed_methods": [
                    { "value": "deterministic", "label": "Deterministic (Exact)" }
                  ]
                }
              ]
            }
            ```

    The options response lists each `attribute_type` with the `unification_method` values it allows. The sample response is shortened to two of the eight types: `PRIMITIVE_EXACT`, `FUZZY_STRING`, `NAME`, `EMAIL`, `PHONE`, `LOCATION`, `DATE`, and `UNIQUE_ID`.

    Each of these requests needs the `internal_cds_unification_rule_view` scope.

---

{% if product_name == "WSO2 Identity Server" %}

## Configure tolerant matching in your deployment

The deployment setting controls whether rules can use tolerant matching. Configure it before creating tolerant rules.

### Turn tolerant matching on

Tolerant matching is turned on or off for the whole Customer Data Directory (CDD) deployment. The `deployment.yaml` shipped with CDD turns it on. A `deployment.yaml` without the setting keeps it off. While tolerant matching is off, **Tolerant** is not offered when creating a rule, and rules already set to **Tolerant** are evaluated as **Exact**.

1. Set the following in `<CDD_HOME>/repository/conf/deployment.yaml` on every instance:

    ```yaml
    identity_resolution:
      fuzzy_matching_enabled: true
    ```

2. Restart the instances.
3. In each organization, [create the tolerant rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/#create-a-rule) it needs.
4. Find each active rule that was already set to **Tolerant** before you turned tolerant matching on. For each rule, use the [Edit a rule](#edit-a-rule) API (`PATCH /unification-rules/<rule_id>`) to make these changes in order:

    1. Send `{"unification_method": "deterministic"}` and wait for a `200` response.
    2. Send `{"unification_method": "fuzzy"}` and wait for a `200` response.

    This lets the rule find profiles that were created or changed while tolerant matching was off. Leave inactive rules off.

### Turn tolerant matching off

Set `identity_resolution.fuzzy_matching_enabled: false`, or remove the setting, and restart the instances. The change takes effect at once:

- Rules set to **Tolerant** keep that setting, and are evaluated as **Exact**. Turning tolerant matching back on restores them, followed by step 4 of [Turn tolerant matching on](#turn-tolerant-matching-on).
- A rule set to **Tolerant** can't be turned off, reordered, or otherwise changed. CDD refuses the change with a `400`, unless the same API request also sets `"unification_method": "deterministic"`. You can still delete the rule.
- Review tasks raised by tolerant matches stay in the queue until an administrator decides on them.
- Similarity search keeps working, and returns exact matches only.

{% endif %}

## Create a rule

{% set steps %}

<!-- vale WSO2-IAM.TooWordy = NO -->

1. Click **Add Unification Rule**.
2. Fill in:
    - **Rule Name** — a name that describes the unification criteria, e.g. `Unify on email`. The name cannot be changed after the rule is created.
    - **Attribute** — the profile attribute to match on. Select the scope, **Identity Attributes** or **Trait**, and the attribute (e.g. `emailaddress`).
    - **How it is matched** — **Exact** matches only the same value. **Tolerant** also matches typos and spelling variations, and sends more matches for review. Keep **Exact** for identifiers. See [Rule structure]({{base_path}}/guides/customer-data/concepts/profile-unification#rule-structure).
    - **What this attribute holds** — the kind of value, such as **Email address** or **Name**. It decides how values are compared and how much a match counts. See [What the attribute holds]({{base_path}}/guides/customer-data/concepts/profile-unification#what-the-attribute-holds).
    - **Priority** — lower numbers mean higher priority. Rules with higher priority are evaluated first. Each rule needs a priority number that no other rule uses.
    - **Enable this rule immediately** — select this option to apply the rule when you create it.
3. Click **Create Rule**.

    ![Create Unification Rule form for an exact rule on the email address identity attribute]({{base_path}}/assets/img/guides/customer-data/unification-rules.png){: width="600" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}

<!-- vale WSO2-IAM.TooWordy = YES -->

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "rule_name": "<rule_name>",
              "property_name": "<scope>.<attribute_name>",
              "attribute_type": "<attribute_type>",
              "unification_method": "<deterministic|fuzzy>",
              "priority": <priority>,
              "is_active": <true|false>
            }'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "attribute_type": "PHONE",
              "unification_method": "deterministic",
              "priority": 5,
              "is_active": true
            }'
            ```

        === "Sample response"

            ```json
            {
              "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "priority": 5,
              "is_active": true,
              "attribute_type": "PHONE",
              "unification_method": "deterministic"
            }
            ```

    A successful request returns `201` with the rule.

    | Field | Console |
    | --- | --- |
    | `rule_name` | **Rule Name**. It cannot be changed later. |
    | `property_name` | **Attribute**, written `<scope>.<attribute>`. |
    | `attribute_type` | **What this attribute holds**: `EMAIL`, `PHONE`, `NAME`, `UNIQUE_ID`, `DATE`, `LOCATION`, or for **Other**, `PRIMITIVE_EXACT` with `deterministic` and `FUZZY_STRING` with `fuzzy`. |
    | `unification_method` | **How it is matched**: `deterministic` for **Exact**, `fuzzy` for **Tolerant**. |
    | `priority` | **Priority**. |
    | `is_active` | **Enable this rule immediately**. |

    Without `unification_method`, the rule uses `deterministic`. Without `attribute_type`, a `deterministic` rule uses `PRIMITIVE_EXACT`, and a `fuzzy` rule is rejected with a `400`. A `priority` that another rule already uses returns a `400` with the `CDS-12004` error code. The request needs the `internal_cds_unification_rule_create` scope.

An attribute can have only one rule. You can't create a rule on:

- An attribute that another rule of your organization already uses.
- `user_id`.
- An application data attribute.
- An **Object** attribute. Create the rule on one of its sub-attributes instead.

For a second rule on the same attribute, the API returns a `409` with the `CDS-12003` error code. For `user_id`, application data, and **Object** attributes, it returns a `400`.

The rule name and the attribute can't change after you create the rule.

!!! note
    **Tolerant** is offered only for attribute kinds where it makes sense — names, email addresses, phone numbers, locations and other free text. Unique identifiers and dates are always compared exactly.

{% if product_name == "WSO2 Identity Server" %}
!!! note
    In {{ product_name }}, **Tolerant** matching is available only when the {{ cd_name }} deployment turns it on. The `deployment.yaml` shipped with the {{ cd_name }} turns it on, and a `deployment.yaml` without the setting keeps it off. While tolerant matching is off, tolerant rules cannot be created and existing ones are evaluated as **Exact**. Any change to an existing **Tolerant** rule is also refused with a `400`, even turning the rule off or changing its priority, unless the same API request sets `"unification_method": "deterministic"`. See [Turn tolerant matching on]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/#turn-tolerant-matching-on).
{% endif %}

---

## Edit a rule

{% set steps %}

1. Click the edit icon of the rule in the list.
2. Select or clear **Enabled** to turn the rule on or off.
3. Click **Update**.

**Rule Name**, **Attribute**, and **Priority** are read-only on this page. To change the priority, [reorder the rule](#reorder-a-rule). In a child organization, rules can't be edited, including the rules a parent organization shares.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    For example, to match the mobile number rule as **Tolerant**:

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "unification_method": "<deterministic|fuzzy>",
              "attribute_type": "<attribute_type>"
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "unification_method": "fuzzy",
              "attribute_type": "PHONE"
            }'
            ```

        === "Sample response"

            ```json
            {
              "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "priority": 5,
              "is_active": true,
              "attribute_type": "PHONE",
              "unification_method": "fuzzy"
            }
            ```

    You can change `priority`, `is_active`, `attribute_type`, and `unification_method`. Only the fields in the body change. A request that sends `rule_name` or `property_name` returns a `400`. A new `attribute_type` or `unification_method` must still be a valid pair: `fuzzy` works only with the attribute types that offer **Tolerant**. When either field changes, the {{ cd_name }} indexes the rule's attribute again for your organization. The request needs the `internal_cds_unification_rule_update` scope.

---

## Reorder a rule

{% set steps %}

Use the up and down arrows in the **Priority** column to change the order in which rules are evaluated.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "priority": <priority> }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "priority": 6 }'
            ```

        === "Sample response"

            ```json
            {
              "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "priority": 6,
              "is_active": true,
              "attribute_type": "PHONE",
              "unification_method": "fuzzy"
            }
            ```

    Pick a priority number that no other rule uses. A number that another rule already uses returns a `400` with the `CDS-12004` error code. The request needs the `internal_cds_unification_rule_update` scope.

Reordering a rule does **not** retroactively merge or un-merge existing profiles — it only affects future unification runs.

---

## Disable a rule

{% set steps %}

Turn off the toggle of the rule in the list and confirm. The rule is skipped during evaluation but stays in the list and keeps its priority.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "is_active": <true|false> }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/673d6c92-92b2-4f8c-9e08-f189a1ad311f' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{ "is_active": false }'
            ```

        === "Sample response"

            ```json
            {
              "rule_id": "673d6c92-92b2-4f8c-9e08-f189a1ad311f",
              "rule_name": "Mobile number",
              "property_name": "identity_attributes.mobile",
              "priority": 6,
              "is_active": false,
              "attribute_type": "PHONE",
              "unification_method": "fuzzy"
            }
            ```

    The rule is skipped during evaluation but stays in the list and keeps its priority. Send `true` to turn it on again. The request needs the `internal_cds_unification_rule_update` scope.

---

## Delete a rule

{% set steps %}

1. Click the delete icon of the rule in the list.
2. Confirm the deletion.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/ae1ae75d-627f-4e5c-8c16-72822894a6fb' \
            -H 'Authorization: Bearer <access_token>'
            ```

    A successful request returns `204` with no body. The request needs the `internal_cds_unification_rule_delete` scope.

Existing merges already recorded under this rule are not reversed.

---

## Related

- [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification) — concepts and field reference.
- [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) — how high a match has to score before profiles are unified.
- [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches) — decide on pairs the service held back.
- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) — the attribute set rules can match on.
{% endif %}
