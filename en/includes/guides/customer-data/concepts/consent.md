{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Consent

**Consent** controls which profile attributes an application can read. When an application reads a profile, the {{ cd_name }} returns the identity attributes. It adds the attributes of the consent categories that the application asks for and that the profile consented to.

Consent applies to reads only. It doesn't decide which applications can create or update profiles. Their scopes do that.

---

## Consent categories

A **consent category** groups profile attributes that a user agrees to share for one purpose, such as marketing or analytics. Your organization defines its consent categories, and each profile records whether it consented to each of them.

| Field | Required | Description |
| --- | --- | --- |
| `category_name` | yes | A name for the category, unique in the organization. Up to 255 characters. |
| `purpose` | yes | What the data is used for: `profiling`, `personalization`, or `destination`. |
| `destinations` | no | The names of the places that the data goes to, for your own reference. |
| `attributes` | no | The profile attributes that the category covers. See [Attributes of a category](#attributes-of-a-category). |
| `category_identifier` | n/a | The ID of the category. The {{ cd_name }} generates it, and ignores a value that you send. |
| `is_mandatory` | n/a | `true` for the mandatory **Identity Data** category. You can't set it. |

For example, a category for product engagement:

```json
{
  "category_name": "Product Engagement",
  "purpose": "profiling",
  "destinations": ["analytics-warehouse"],
  "attributes": [
    { "attribute_name": "traits.engagement_score" },
    { "attribute_name": "traits.product_interests" },
    {
      "attribute_name": "application_data.events.event_name",
      "application_identifier": "<application_id>"
    }
  ]
}
```

You manage consent categories through the {% if product_name == "WSO2 Identity Server" %}[{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/){% else %}{{ cd_name }} API{% endif %}. The Console doesn't list them. See [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent).

### Attributes of a category

Each attribute names a [profile attribute]({{base_path}}/guides/customer-data/concepts/profile-attributes) that your organization defines. The {{ cd_name }} rejects a category that names an attribute that doesn't exist, with a `400` and the `CDS-14001` error code. It fills in the `scope` of each attribute from the attribute name.

- **Identity attributes and traits.** A category releases the whole top-level attribute. Naming `traits.address.city` releases the whole `traits.address`, and naming `traits.address` is enough to release its sub-attributes.
- **Application data.** Give the ID of the application in `application_identifier`, as it appears on the attribute. A category releases one data group of one application: `application_data.events.event_name` releases the whole `events` value of that application. If two applications store data under the same key, each needs its own entry.

When you delete a profile attribute, the {{ cd_name }} removes it from every consent category.

### Consent is given per category

A profile consents to a whole category or not at all. It can't consent to some attributes of a category and not to others. If users need to choose more finely, define smaller categories. For example, define **Marketing - Contact** and **Marketing - Preferences** instead of one **Marketing** category, so that users can consent to each of them.

---

## The identity data category

When you [enable the {{ cd_name }}]({{base_path}}/guides/customer-data/enable-customer-data-directory), it creates a mandatory consent category named **Identity Data**. It covers every identity attribute of your organization. When an identity attribute is added or removed in {{ product_name }}, the category follows, without any action from you.

The Identity Data category:

- always applies. Every application that reads a profile gets its identity attributes, even when it doesn't ask for the category.
- has no consent record on a profile, and a profile can't withdraw it.
- can't be updated or deleted. The {{ cd_name }} returns a `403` with the `CDS-14006` error code.

`GET /consent-categories` lists it with `"is_mandatory": true` and its current attributes.

---

## Consent records of a profile

Each profile has one consent record for each category that it consented to or withdrew from:

| Field | Description |
| --- | --- |
| `category_identifier` | The ID of the consent category. |
| `is_consented` | `true` if the profile consented, `false` if it withdrew its consent. |
| `consented_at` | When the record was last set. The {{ cd_name }} sets it to the current time when you leave it out. |

A new profile has no records. A category without a record counts as not consented. Setting the consent of a profile replaces all its records with the ones that you send. To record and read consent, see [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent#record-the-consent-of-a-profile).

Reading and setting consent records need their own scopes, `internal_cds_profile_consent_view` and `internal_cds_profile_consent_update`. The profile scopes don't allow them. A consent opens profile data to every application that asks for the category. Give the update scope only to the application that records the user's choice, not to every application that updates profiles.

When a profile is deleted, its consent records are deleted with it. When you delete a consent category, the {{ cd_name }} deletes the consent records of every profile for it.

---

## How consent filters a profile

To read the attributes of a category, an application passes the category ID in the `consentCategoryId` query parameter. Pass more than one ID repeated or separated by commas:

```text
GET /profiles/{profileId}?consentCategoryId=<marketing_category_id>,<analytics_category_id>
```

The response holds:

- `profile_id`, `user_id`, `meta`, `merged_to`, and `merged_from`, always.
- the attributes of the Identity Data category, always.
- the attributes of each requested category that the profile consented to.
- the application data of the calling application that a requested category covers, when the profile consented to that category. An application never reads another application's data.

A requested category that the profile hasn't consented to, or withdrew, adds nothing. The {{ cd_name }} ignores a category ID that your organization doesn't define.

{% if product_name == "WSO2 Identity Server" %}
An application that your organization lists in its `system_applications` setting isn't filtered by consent. It gets the full profile.
{% endif %}

### Example

Your organization defines two categories besides Identity Data:

| Category | Attributes |
| --- | --- |
| Marketing | `traits.age`, and `application_data.purchases` of the CRM application |
| Analytics | `traits.last_login` |

A profile consented to Marketing and withdrew from Analytics. The CRM application reads the profile:

| `consentCategoryId` | The response holds |
| --- | --- |
| none | The identity attributes |
| Marketing | The identity attributes, `traits.age`, and the CRM application's `purchases` |
| Analytics | The identity attributes |
| Marketing and Analytics | The identity attributes, `traits.age`, and the CRM application's `purchases` |

### Searches

{% if product_name == "WSO2 Identity Server" %}[Searching profiles]({{base_path}}/guides/customer-data/guides/search-profiles){% endif %}{% if product_name != "WSO2 Identity Server" %}Searching profiles{% endif %} follows the same rules. Each profile in the results is filtered by its own consent records, so two profiles on the same page can show different attributes. A search finds a profile only by a value that the application could read on it.

---

## Consent and merged profiles

Consent records stay with the profile that they were recorded on. When two profiles merge, the {{ cd_name }} doesn't move or combine their consent records.

When you read a profile that has merged into another one, you get the data of the profile that it merged into. That data is filtered by the consent records of the profile ID that you read. Record consent on the profile ID that your application reads.

---

## Consent in organizations

Child organizations use the consent categories of the root organization, and can't create, change, or delete them. Each profile of a child organization has its own consent records. See [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations).

---

## Related

- [Profiles]({{base_path}}/guides/customer-data/concepts/profiles)
- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent)
{% if product_name == "WSO2 Identity Server" %}
- [Search profiles]({{base_path}}/guides/customer-data/guides/search-profiles)
- [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/)
{% endif %}
{% endif %}
