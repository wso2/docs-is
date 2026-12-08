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

- Has a `user_id`, set when the user is created in {{ product_name }}, when the user signs in with the profile cookie, or when your backend links the profile. See [Link a temporary profile to a user](#link-a-temporary-profile-to-a-user).
- Acts as the master record for that identity
- May have one or more temporary profiles merged into it over time
- Takes its `identity_attributes` from {{ product_name }}, the source of truth for them. A request that changes them fails with `CDS-11018`. When a temporary profile merges into the permanent profile, the identity attributes of the temporary profile fill only the attributes that the permanent profile has no value for.

---

## Link a temporary profile to a user

A temporary profile has no `user_id`. When the visitor registers or signs in, the temporary profile must be linked to the user. After the link, profiles that share the `user_id` merge into one permanent profile. You can link a profile in two ways:

| Method | How it works | Requirement |
| --- | --- | --- |
| **Profile cookie** | Your backend sets the `cds_profile` cookie in the visitor's browser. {{ product_name }} reads the cookie when the visitor registers or signs in, and links the profile. | The browser must send the cookie to {{ product_name }}. Thus, your application and {{ product_name }} must use the same parent domain. You must trust every host under that domain.{% if product == "asgardeo" %} In {{ product_name }}, this needs [custom domains]({{base_path}}/guides/branding/configure-custom-domains/).{% endif %} Your application removes the cookie when the user signs out. |
| **Link API** | After the user signs in, your backend calls `POST /t/<organization-handle>/cds/api/v1/profiles/link` with the `profile_id` and the user ID. | The `internal_cds_profile_link` scope. No domain requirement. |

Choose the method that fits your setup. The profile cookie works only when your application and {{ product_name }} use the same parent domain, and only when you trust every host under that domain. The link API works with any domain. For the steps, see [Link with the profile cookie]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-with-the-profile-cookie) and [Link from your backend]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-from-your-backend).

The link API rejects the call when the profile is already linked to a different user, or when {{ product_name }} has no user with the given ID.

{% if product_name == "WSO2 Identity Server" %}

---

## Profiles of {{ product_name }} users

{{ product_name }} keeps the permanent profile of each user in step with the user:

- When a user is created, the {{ cd_name }} creates the user's permanent profile.
- When the user's attributes change, the identity attributes of the profile change with them.
- When the user is deleted, the {{ cd_name }} deletes the user's permanent profile and the profiles merged into it.

If the permanent profile of a user is missing, for example after someone deletes it, the {{ cd_name }} creates a new one the next time the user's attributes change.

For what happens when the {{ cd_name }} can't be reached, see [Data sync with {{ product_name }}]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).

{% endif %}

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

!!! note "Application data"
    - `application_data` uses the application ID as its key{% if product_name == "WSO2 Identity Server" %}, or the OAuth client ID when `application_identifier_type` in `<CDD_HOME>/repository/conf/deployment.yaml` is `client_id`{% endif %}.
    - `GET /profiles/{profileId}` returns `application_data` only when you pass `includeApplicationData=true`, and then returns only the entry of the calling application, filtered by consent. See [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile).

![Profile Structure]({{base_path}}/assets/img/guides/customer-data/profile-structure.png){: width="auto" style="display: block; margin: 0;"}

---

## Temporary profile retention

The {{ cd_name }} deletes a temporary profile that has not been updated for the retention period, together with its cookies, application data, and consents. A visit that does not change the profile does not reset the period. Permanent profiles, and profiles that are part of a merge, are never deleted this way. Deletion is permanent.

By default, a temporary profile is deleted after 90 days without an update, and the cleanup runs every 30 days. A child organization follows the settings of its root organization. To change them, see [Set temporary profile retention]({{base_path}}/guides/customer-data/administration/configure-access-and-retention/#set-temporary-profile-retention).

---

## Related

- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification)
{% endif %}
