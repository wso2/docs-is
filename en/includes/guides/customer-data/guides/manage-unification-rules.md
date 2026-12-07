{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Manage unification rules

Unification rules tell the {{ cd_name }} when two profiles should be recognized as the same person and merged. Manage them from the **Customer Data** page in the Console, under **Unification Rules**.

For a conceptual overview see [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules).

---

## View unification rules

{% set steps %}

1. From the Console, go to **Customer Data** and select **Unification Rules**.
2. The list shows every rule defined for your organization, ordered by priority, lowest number first. In a child organization, the list holds the rules that the root organization shares, in the root organization's order.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
      -H 'Authorization: Bearer <access_token>'
    ```

    The response is an array of the rules. In a child organization, it holds the rules that the root organization shares. The request needs the `internal_cds_unification_rule_view` scope.
{% else %}
{{ steps }}
{% endif %}

![Unification rules list]({{base_path}}/assets/img/guides/customer-data/unification-rules-list.png){: width="auto" style="display: block; margin: 0;"}

---

## Create a rule

{% set steps %}

1. Click **Add Unification Rule**.
2. Fill in:
    - **Rule Name** — a name that describes the unification criteria, e.g. `Unify on email`. The name cannot be changed after the rule is created.
    - **Attribute** — the profile attribute to match on. Select the scope, **Identity Attributes** or **Trait**, and the attribute (e.g. `emailaddress`).
    - **How it is matched** — **Exact** matches only the same value. Dates, phone numbers and unique identifiers are put in a standard form first, so `ABC123` and `abc123` match as unique identifiers. Names, email addresses and locations must be identical character for character. Keep **Exact** for identifiers, where a difference means a different person. **Tolerant** also matches typos and spelling variations. It finds duplicates that exact matching misses, and sends more matches for an administrator to confirm.
    - **What this attribute holds** — the kind of value the attribute carries: **Email address**, **Phone number**, **Name**, **Unique identifier**, **Date (e.g. date of birth)**, **Location / address** or **Other**. This decides how values are compared and how much a match counts. **Unique identifier** and **Date (e.g. date of birth)** are offered only with **Exact**. See [what the attribute holds]({{base_path}}/guides/customer-data/concepts/unification-rules#what-the-attribute-holds).
    - **Priority** — lower numbers mean higher priority. Rules with higher priority are evaluated first. Each rule needs a priority number that no other rule uses.
    - **Enable this rule immediately** — select this option to apply the rule when you create it.
3. Click **Create Rule**.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/unification-rules' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{
        "rule_name": "Email",
        "property_name": "identity_attributes.emailaddress",
        "attribute_type": "EMAIL",
        "unification_method": "deterministic",
        "priority": 1,
        "is_active": true
      }'
    ```

    | Field | Console |
    |---|---|
    | `rule_name` | **Rule Name**. It cannot be changed later. |
    | `property_name` | **Attribute**, written `<scope>.<attribute>`. |
    | `attribute_type` | **What this attribute holds**: `EMAIL`, `PHONE`, `NAME`, `UNIQUE_ID`, `DATE`, `LOCATION`, or for **Other**, `PRIMITIVE_EXACT` with `deterministic` and `FUZZY_STRING` with `fuzzy`. |
    | `unification_method` | **How it is matched**: `deterministic` for **Exact**, `fuzzy` for **Tolerant**. |
    | `priority` | **Priority**. |
    | `is_active` | **Enable this rule immediately**. |

    Without `unification_method`, the rule uses `deterministic`. Without `attribute_type`, a `deterministic` rule uses `PRIMITIVE_EXACT`, and a `fuzzy` rule is rejected with a `400`. A `priority` that another rule already uses returns a `400` with the `CDS-12004` error code. The request needs the `internal_cds_unification_rule_create` scope.
{% else %}
{{ steps }}
{% endif %}

An attribute can have only one rule. You can't create a rule on:

- An attribute that another rule of your organization already uses.
- `user_id`.
- An application data attribute.
- An **Object** attribute. Create the rule on one of its sub-attributes instead.

{% if product_name == "WSO2 Identity Server" %}
For a second rule on the same attribute, the API returns a `409` with the `CDS-12003` error code. For `user_id`, application data, and **Object** attributes, it returns a `400`.
{% endif %}

The rule name and the attribute can't change after you create the rule.

!!! note
    **Tolerant** is offered only for attribute kinds where it makes sense — names, email addresses, phone numbers, locations and other free text. Unique identifiers and dates are always compared exactly.

{% if product_name == "WSO2 Identity Server" %}
!!! note
    In {{ product_name }}, **Tolerant** matching is available only when the {{ cd_name }} deployment turns it on. The `deployment.yaml` shipped with the {{ cd_name }} turns it on, and a `deployment.yaml` without the setting keeps it off. While tolerant matching is off, tolerant rules cannot be created and existing ones are evaluated as **Exact**. Any change to an existing **Tolerant** rule is also refused with a `400`, even turning the rule off or changing its priority, unless the same API request sets `"unification_method": "deterministic"`. See [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching).
{% endif %}

![Unification Rules]({{base_path}}/assets/img/guides/customer-data/unification-rules.png){: width="auto" style="display: block; margin: 0;"}

---

## Edit a rule

{% set steps %}

1. Click the edit icon of the rule in the list.
2. Select or clear **Enabled** to turn the rule on or off.
3. Click **Update**.

**Rule Name**, **Attribute**, and **Priority** are read-only on this page. To change the priority, [reorder the rule](#reorder-a-rule). In a child organization, rules can't be edited, including the rules a parent organization shares.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    For example, to match a rule on a name attribute as **Tolerant**:

    ```bash
    curl -X PATCH '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{
        "unification_method": "fuzzy",
        "attribute_type": "NAME"
      }'
    ```

    You can change `priority`, `is_active`, `attribute_type`, and `unification_method`. Only the fields in the body change. A request that sends `rule_name` or `property_name` returns a `400`. A new `attribute_type` or `unification_method` must still be a valid pair: `fuzzy` works only with the attribute types that offer **Tolerant**. When either field changes, the {{ cd_name }} indexes the rule's attribute again for your organization. The request needs the `internal_cds_unification_rule_update` scope.
{% else %}
{{ steps }}
{% endif %}

---

## Reorder a rule

{% set steps %}

Use the up and down arrows in the **Priority** column to change the order in which rules are evaluated.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl -X PATCH '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{ "priority": 2 }'
    ```

    Pick a priority number that no other rule uses. A number that another rule already uses returns a `400` with the `CDS-12004` error code. The request needs the `internal_cds_unification_rule_update` scope.
{% else %}
{{ steps }}
{% endif %}

Reordering a rule does **not** retroactively merge or un-merge existing profiles — it only affects future unification runs.

---

## Disable a rule

{% set steps %}

Turn off the toggle of the rule in the list and confirm. The rule is skipped during evaluation but stays in the list and keeps its priority.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl -X PATCH '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{ "is_active": false }'
    ```

    The rule is skipped during evaluation but stays in the list and keeps its priority. Send `true` to turn it on again. The request needs the `internal_cds_unification_rule_update` scope.
{% else %}
{{ steps }}
{% endif %}

---

## Delete a rule

{% set steps %}

1. Click the delete icon of the rule in the list.
2. Confirm the deletion.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    ```bash
    curl -X DELETE '{{content.cds.baseUrl}}/cds/api/v1/unification-rules/<rule_id>' \
      -H 'Authorization: Bearer <access_token>'
    ```

    The request needs the `internal_cds_unification_rule_delete` scope.
{% else %}
{{ steps }}
{% endif %}

Existing merges already recorded under this rule are not reversed.

---

## Related

- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) — concepts and field reference.
- [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) — how high a match has to score before profiles are unified.
- [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches) — decide on pairs the service held back.
- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) — the attribute set rules can match on.
{% endif %}
