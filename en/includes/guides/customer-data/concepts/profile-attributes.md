{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Profile attributes

**Profile attributes** define the shape of data that can be stored on a profile for your organization. They control attribute names, types, mutability, and how values are resolved when two profiles are merged.

Together, the set of profile attributes defined for your organization makes up the **profile attribute schema**.

---

## Scopes

Profile attributes are organized into three scopes:

| Scope | Description |
| --- | --- |
| `identity_attributes` | Attributes sourced from the identity system (e.g. email, phone, name from {{ product_name }} claims) |
| `traits` | Behavioral or preference data managed by the application (e.g. language, segments) |
| `application_data` | Per-application attributes, scoped by the application's ID |

---

## Attribute fields

| Field | Required | Description |
| --- | --- | --- |
| `attribute_name` | yes | Dot-notation path including scope prefix. Up to 255 characters, with at most 4 levels below the scope. |
| `display_name` | no | Human-readable label. Up to 50 characters: letters, digits, spaces, `.`, `-`, `_`, and `+`. Generated from the attribute name when omitted. |
| `value_type` | yes | One of the supported data types (see below) |
| `merge_strategy` | yes | How to resolve the value when two profiles are merged |
| `mutability` | no (defaults to `readWrite`) | Read/write behavior (see below) |
| `multi_valued` | no | If `true`, the attribute holds an array of the declared type |
| `canonical_values` | no | The allowed values, each a `value` and a `label`. Use only with `string` attributes. |
| `sub_attributes` | no | Child attributes when `value_type` is `complex` |
| `application_identifier` | yes, for `application_data` | The ID of the application the attribute is scoped to |

---

## Supported value types

| Type | Description |
| --- | --- |
| `string` | Plain text |
| `integer` | Whole number |
| `decimal` | Floating-point number |
| `boolean` | `true` / `false` |
| `date` | Calendar date |
| `date_time` | Date and time |
| `epoch` | Unix timestamp in milliseconds, sent as a string (for example `"1700000000000"`) |
| `complex` | Nested object, define child fields in `sub_attributes` |

---

## Mutability

Mutability controls whether an attribute value can be changed once set.

| Value | Meaning |
| --- | --- |
| `readWrite` | Can be freely read and updated |
| `readOnly` | System-managed, cannot be updated by applications (e.g. `meta.created_at`). An attribute that you define as `readOnly` can't be written at all, so it stays empty. |
| `writeOnly` | Behaves like `readWrite`: values are returned on reads. Don't use it to hide a value. |
| `immutable` | Must be set at creation, cannot be changed (e.g. `profile_id`) |
| `writeOnce` | Can be empty initially; once set, cannot be updated (e.g. `user_id`) |

---

## Merge strategies

When two profiles are unified, the merge strategy for each attribute decides which value wins.

| Strategy | Behavior |
| --- | --- |
| `overwrite` | The incoming profile's value replaces the existing one. An empty incoming value keeps the existing one. |
| `combine` | For a multi-valued attribute, the values of both profiles are combined into one array. Duplicate values are dropped, except in `complex` attributes. Multi-valued `date` and `epoch` attributes are not combined. The incoming value replaces the existing one. For a single-valued `complex` attribute, the two objects are merged field by field. For any other single-valued attribute, the incoming value replaces the existing one. |

<span id="what-happens-when-you-change-merge_strategy"></span>

### Change a merge strategy

A new `merge_strategy` applies only to merges that happen after you change it. Profiles that were merged before keep their values, and are not merged again.

If you switch a single-valued attribute to `combine`, also select **Allow Multiple Values for this attribute** to keep the values of both profiles. Without it, a single-valued **Object** attribute merges the sub-attribute values of both profiles into one object. Any other single-valued attribute takes the incoming value, as with `overwrite`.

---

## Core attributes

These attributes are built into every profile and cannot be modified:

| Attribute | Type | Mutability |
| --- | --- | --- |
| `profile_id` | `string` | `immutable` |
| `user_id` | `string` | `writeOnce` |
| `meta.created_at` | `date_time` | `readOnly` |
| `meta.updated_at` | `date_time` | `readOnly` |
| `meta.location` | `string` | `readOnly` |

---

## Staying in sync with {{ product_name }}

`identity_attributes` mirror the attributes of {{ product_name }}. When an attribute is added, updated, or deleted, the service automatically reconciles its local attribute set so the two stay aligned, no manual action is needed. You cannot add or update identity attributes yourself. The API returns a `400` with the `CDS-13006` error code.

{% if product_name == "WSO2 Identity Server" %}
If the {{ cd_name }} can't be reached when an attribute changes in {{ product_name }}, the change isn't synced. See [Data sync with {{ product_name }}]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).

Only local claims mapped to SCIM 2.0 attributes become identity attributes. The account-state claims under `http://wso2.org/claims/identity/`, such as `accountLocked`, are left out unless `idp.include_identity_claims` is `true` in `<CDD_HOME>/repository/conf/deployment.yaml`.
{% endif %}

After you delete an attribute, the service removes its values from every profile in the background. Until it finishes, creating an attribute with the same name returns a `409` with the `CDS-13007` error code.

---

## Related

- [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes)
- [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification)
{% endif %}
