{% if product_name == "WSO2 Identity Server" and is_version > "7.2.0" %}

# Search profiles

Find profiles in the Customer Data Directory (CDD) by the exact values they hold, by values close to the ones you give, or by both. All three use `GET /profiles`. A search never unifies profiles or raises review tasks.

The request needs an access token with the `internal_cds_profile_view` scope, or `internal_org_cds_profile_view` in a [child organization]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#use-cdd-in-a-child-organization).

## Search by exact values

Pass each condition as `filter`, written `<attribute> <operator> <value>`:

```bash
curl -G "{{content.cds.baseUrl}}/cds/api/v1/profiles" \
  -H "Authorization: Bearer <access_token>" \
  --data-urlencode "filter=identity_attributes.emailaddress eq john@example.com"
```

| Operator | Matches |
|---|---|
| `eq` | Values equal to the one given. |
| `co` | Values that contain the one given. |
| `sw` | Values that start with the one given. |

These are the only supported operators. Any other operator, such as `ne`, returns a `400` with the `CDS-11010` error code.

On the default inbuilt SQLite database and on PostgreSQL, `eq` is case-sensitive, so `traits.city eq colombo` doesn't find `Colombo`, while `co` and `sw` ignore case. On MySQL, Microsoft SQL Server, and Oracle, case sensitivity depends on the collation of the database.

To apply more than one condition, repeat `filter`, or join conditions in one value with ` and `. A profile is returned only when it satisfies every condition.

```bash
curl -G "{{content.cds.baseUrl}}/cds/api/v1/profiles" \
  -H "Authorization: Bearer <access_token>" \
  --data-urlencode "filter=traits.city eq Colombo and traits.membership sw gold"
```

### Filter on complex attributes and application data

Name a field of a complex attribute by its path, such as `traits.address.city`.

Name a field of application data by the application and the path of the field, such as `application_data.<application_id>.prefs.color`. Use `*` as the application to match the data of any application:

```bash
curl -G "{{content.cds.baseUrl}}/cds/api/v1/profiles" \
  -H "Authorization: Bearer <access_token>" \
  --data-urlencode "filter=application_data.*.prefs.color eq blue"
```

!!! note
    An application reads only its own application data, unless the organization lists the application in its `system_applications` setting. For an application that the setting doesn't list, a condition on application data matches only the application's own data, and `*` stands for the application itself.

## Search by similarity

Pass the values as `fuzzyFilter` to find profiles whose values are close to them, such as `Jonathon Smyth` for `Jonathan Smith`:

```bash
curl -G "{{content.cds.baseUrl}}/cds/api/v1/profiles" \
  -H "Authorization: Bearer <access_token>" \
  --data-urlencode "fuzzyFilter=identity_attributes.name eq Jonathan Smith" \
  --data-urlencode "threshold=0.8"
```

A similarity search compares values with the organization's own active [unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules), the same way unification does:

- An attribute is searched only when an active rule uses it. The rule's kind, such as a name or an email address, decides how two values are compared.
- Similar values are found only through rules set to **Tolerant**. A rule set to **Exact** finds values that are equal once the rule's kind normalizes them. For example, it matches unique identifiers that differ only in case, or phone numbers that differ only in formatting. Email addresses, names, and other text must be identical. A `filter` with `eq` compares the stored values as they are.
- [Tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching) must be on for the deployment. While tolerant matching is off, a similarity search returns exact matches only.

`fuzzyFilter` always uses `eq`. Repeat it to search on more than one attribute. `fuzzyFilter` searches `identity_attributes` and `traits` only. A `fuzzyFilter` condition on application data is ignored without an error, so a search with only such conditions returns no profiles.

Each profile returned carries:

| Field | Description |
|---|---|
| `match_score` | How alike the profile and the values are, from 0 to 1. This is the score of the highest-priority rule that agreed. A rule that disagrees doesn't lower it. While [**Automatically unify exact-rule matches**]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#automatically-unify-exact-rule-matches) is selected, which is the default, a profile that meets a rule set to **Exact** scores 1, whatever that rule's priority. |
| `score_breakdown` | The score of each rule that had something to compare, keyed by the rule's attribute (its `property_name`), such as `identity_attributes.name`. |

```json
{
  "profiles": [
    {
      "profile_id": "e8bf7337-4049-4d92-9545-711894ab2af3",
      "meta": {
        "created_at": "2026-10-02T08:15:00Z",
        "updated_at": "2026-11-12T10:41:00Z",
        "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/e8bf7337-4049-4d92-9545-711894ab2af3"
      },
      "match_score": 0.9,
      "score_breakdown": { "identity_attributes.name": 0.9 }
    }
  ],
  "pagination": { "count": 1, "page_size": 5 }
}
```

Profiles are returned highest score first. `threshold` is the lowest score returned. When you leave it out, the organization's review threshold is used, 0.75 unless the organization [changed it]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#review-threshold). A `threshold` that isn't a number returns a `400` error. The automatic unification threshold plays no part in a search.

### Combine similarity and exact values

Pass both `fuzzyFilter` and `filter` to return only the profiles that are close on the `fuzzyFilter` values and meet every `filter` condition exactly:

```bash
curl -G "{{content.cds.baseUrl}}/cds/api/v1/profiles" \
  -H "Authorization: Bearer <access_token>" \
  --data-urlencode "fuzzyFilter=identity_attributes.name eq Jonathan Smith" \
  --data-urlencode "filter=traits.city eq Colombo"
```

## Choose what is returned

Each profile in a search result carries `profile_id`, `user_id`, `meta` and `merged_from`. Name the other fields you need in `attributes`, separated by commas. A scope returns every attribute, and `<scope>.<attribute>` returns one:

```bash
--data-urlencode "attributes=identity_attributes,traits.city"
```

### Results filtered by consent

A search returns only what the calling application can read when it fetches a single profile. An application listed in the organization's `system_applications` setting gets full profiles. Any other application gets, for each profile, its own application data and the attributes that the profile consented to share. Without `consentCategoryId`, those attributes are only the identity attributes, which the mandatory consent category covers. Pass the IDs of other consent categories in `consentCategoryId`, repeated or separated by commas.

A condition selects a profile only by a value that the application can read on that profile. The search drops the other profiles from the page, so a page can hold fewer profiles than `page_size` even when `next_cursor` points to more.

## Page through results

| Parameter | Description |
|---|---|
| `page_size` | Profiles per page, 5 by default and 200 at most. A negative value or a value that isn't a number returns a `400` error. |
| `cursor` | The `next_cursor` or `previous_cursor` of the previous page, to fetch the page after or before it. A cursor that isn't valid returns a `400` error. |

A similarity search returns a single page of the best matches. It has no cursors, so raise `page_size` to see more.

## Related

- [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching)
- [Customer Data Directory API]({{base_path}}/apis/customer-data-directory-rest-api/)

{% endif %}
