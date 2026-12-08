{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Profiles

A **profile** is the central entity in the {{ cd_name }}. It represents a single person's collected data, their identity attributes, behavioral traits, and per application data unified across all interactions.

![Profile List]({{base_path}}/assets/img/guides/customer-data/temporary-profiles-list.png){: width="auto" style="display: block; margin: 0;"}

---

## Temporary and permanent profiles

Profiles are either **temporary** (anonymous) or **permanent** (identified).

### Temporary profile

- Created when an anonymous user first interacts (e.g. visits a website)
- Has no `user_id`
- Accumulates behavioral data during the anonymous session
- Merges with a matching temporary profile into a new temporary profile, which gets a new `profile_id`. The `merged_to` field of both original profiles points to the new profile. If one of the two was already merged, the other joins that merged profile instead, and no new profile is created.
- Expires after a period without updates, and the {{ cd_name }} then deletes it. See [Temporary profile retention](#temporary-profile-retention).

### Permanent profile

- Has a `user_id`, set when the user is created in {{ product_name }}, when the user signs in with the profile cookie, or when your backend links the profile. See [Link profiles to users]({{base_path}}/guides/customer-data/use-cases/#link-profiles-to-users).
- Acts as the master record for that identity
- May have one or more temporary profiles merged into it over time
- Takes its `identity_attributes` from {{ product_name }}, the source of truth for them. A request that changes them fails with `CDS-11018`. When a temporary profile merges into the permanent profile, the identity attributes of the temporary profile fill only the attributes that the permanent profile has no value for.

---

## Profile structure

| Field | Description |
| --- | --- |
| `profile_id` | System generated UUID. Immutable. |
| `user_id` | The user's ID from {{ product_name }}. Absent on anonymous profiles. |
| `anonymous_profile_tracker` | The ID that the profile cookie carries. Returned when the profile is created. |
| `identity_attributes` | Attributes sourced from the identity system (e.g. email, phone, name). Keyed by attribute name. |
| `traits` | Behavioral or preference data (e.g. download count, segment tags). |
| `application_data` | Per-application data, keyed by the application's ID. |
| `meta.created_at` | When the profile was created. Read-only. |
| `meta.updated_at` | When the profile was last modified. Read-only. |
| `meta.location` | The URL of the profile in the {{ cd_name }} API. Read-only. |
| `merged_from` | References to profiles that were unified into this one. |
| `merged_to` | Set on child profiles, points to the master profile they were merged into. |

{% if product_name == "WSO2 Identity Server" %}
!!! note "Application data"
    - `application_data` uses the application ID as its key, or the OAuth client ID when `application_identifier_type` in `<CDD_HOME>/repository/conf/deployment.yaml` is `client_id`.
    - `GET /profiles/{profileId}` returns `application_data` only when you pass `includeApplicationData=true`, and then returns only the entry of the calling application, filtered by [consent]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile). The response holds the application data that a category in `consentCategoryId` covers, when the profile consented to that category. An application that the organization lists in its `system_applications` setting reads the data of every application, without consent filtering.
{% endif %}

![Profile Structure]({{base_path}}/assets/img/guides/customer-data/profile-structure.png){: width="auto" style="display: block; margin: 0;"}

---

## Temporary profile retention

The {{ cd_name }} deletes a temporary profile that has not been updated for the retention period, together with its cookies, application data, and consents. A visit that does not change the profile does not reset the period. Permanent profiles, and profiles that are part of a merge, are never deleted this way. Deletion is permanent.

Set the period from the **Customer Data** page in the Console, under **Settings** → **Temporary profile retention**:

- **Retention period**: The number of days without an update before a temporary profile is deleted. The default is 90 days.
- **Cleanup interval**: The number of days between two cleanups. The default is 30 days. The interval counts from when the {{ cd_name }} starts, so the first cleanup after a restart runs one interval later.

A child organization follows the settings of its root organization.

---

## Related

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules)
{% endif %}
