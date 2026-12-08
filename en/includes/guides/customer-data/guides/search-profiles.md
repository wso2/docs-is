{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}

# Search profiles

Find profiles in the Customer Data Directory (CDD) by the exact values they hold, by values close to the ones you give, or by both. All three use `GET /profiles`. A search never unifies profiles or raises review tasks.

The request needs an [access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service profile management API**, with the `internal_cds_profile_view` scope, or `internal_org_cds_profile_view` in a [child organization]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#use-cdd-in-a-child-organization).

## Search by exact values

Pass each condition as `filter`, written `<attribute> <operator> <value>`:

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=<attribute> <operator> <value>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=identity_attributes.emailaddress eq john.smith@gmail.com'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:29.598418Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "merged_from": [
                {
                  "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
                  "reason": "system:user_id_match"
                },
                {
                  "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
                  "reason": "system:user_id_match"
                }
              ]
            }
          ]
        }
        ```

| Operator | Matches |
| --- | --- |
| `eq` | Values equal to the one given. |
| `co` | Values that contain the one given. |
| `sw` | Values that start with the one given. |

These are the only supported operators. Any other operator, such as `ne`, returns a `400` with the `CDS-11010` error code.

{% if product_name == "WSO2 Identity Server" %}
On the default inbuilt SQLite database and on PostgreSQL, `eq` is case-sensitive, so `traits.loyalty_tier eq Gold` doesn't find `gold`, while `co` and `sw` ignore case. On MySQL, Microsoft SQL Server, and Oracle, case sensitivity depends on the collation of the database.
{% endif %}

To apply more than one condition, repeat `filter`, or join conditions in one value with ` and `. A profile is returned only when it satisfies every condition.

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=<attribute> <operator> <value> and <attribute> <operator> <value>' \
        --data-urlencode 'consentCategoryId=<consent_category_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=traits.loyalty_tier eq gold and traits.interests co running' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:29.598418Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "merged_from": [
                {
                  "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
                  "reason": "system:user_id_match"
                },
                {
                  "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
                  "reason": "system:user_id_match"
                }
              ]
            }
          ]
        }
        ```

The sample passes `consentCategoryId` because the traits that it filters on belong to a consent category. See [Results filtered by consent](#results-filtered-by-consent).

### Filter on complex attributes and application data

Name a field of a complex attribute by its path, such as `traits.address.city`.

Name a field of application data by the application and the path of the field, such as `application_data.<application_id>.prefs.color`. Use `*` as the application to match the data of any application:

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=application_data.<application_id|*>.<attribute> <operator> <value>' \
        --data-urlencode 'consentCategoryId=<consent_category_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=application_data.*.preferred_store sw Austin' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:29.598418Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "merged_from": [
                {
                  "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
                  "reason": "system:user_id_match"
                },
                {
                  "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
                  "reason": "system:user_id_match"
                }
              ]
            }
          ]
        }
        ```

!!! note
    An application reads only its own application data, unless the organization lists the application in its `system_applications` setting. For an application that the setting doesn't list, a condition on application data matches only the application's own data, and `*` stands for the application itself. The condition also matches only when a consent category that you pass in `consentCategoryId` covers the attribute, and the profile consented to that category.

## Search by similarity

Pass the values as `fuzzyFilter` to find profiles whose values are close to them, such as `Emilie Johnson` for `Emily Johnson`:

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=<attribute> eq <value>' \
        --data-urlencode 'threshold=<score>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=identity_attributes.displayName eq Emilie Johnson' \
        --data-urlencode 'threshold=0.8'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 2,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "790a22f5-075a-4063-a480-148912fd9f55",
              "meta": {
                "created_at": "2026-12-07T17:18:27.151609Z",
                "updated_at": "2026-12-07T17:18:42.457627Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/790a22f5-075a-4063-a480-148912fd9f55"
              },
              "merged_from": [
                {
                  "profile_id": "fc6319fd-b679-4a98-be8d-cc453d346c04",
                  "reason": "Name tolerant"
                },
                {
                  "profile_id": "5fb13cbb-1c62-4a54-9e47-7b2de00c3f9a",
                  "reason": "Name tolerant"
                }
              ],
              "match_score": 0.9,
              "score_breakdown": {
                "identity_attributes.displayName": 0.9
              }
            },
            {
              "profile_id": "d7f088f9-cab7-444b-99d0-8cea674fa5a4",
              "meta": {
                "created_at": "2026-12-07T17:29:43.906339Z",
                "updated_at": "2026-12-07T17:29:43.906339Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/d7f088f9-cab7-444b-99d0-8cea674fa5a4"
              },
              "match_score": 0.9,
              "score_breakdown": {
                "identity_attributes.displayName": 0.9
              }
            }
          ]
        }
        ```

A similarity search compares values with the organization's own active [unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules), the same way unification does:

- An attribute is searched only when an active rule uses it. The rule's kind, such as a name or an email address, decides how two values are compared.
- Similar values are found only through rules set to **Tolerant**. A rule set to **Exact** finds values that are equal once the rule's kind normalizes them. For example, it matches unique identifiers that differ only in case, or phone numbers that differ only in formatting. Email addresses, names, and other text must be identical. A `filter` with `eq` compares the stored values as they are.
{% if product_name == "WSO2 Identity Server" %}
- [Tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching) must be on for the deployment. While tolerant matching is off, a similarity search returns exact matches only.
{% endif %}

`fuzzyFilter` always uses `eq`. Repeat it to search on more than one attribute. `fuzzyFilter` searches `identity_attributes` and `traits` only. A `fuzzyFilter` condition on application data is ignored without an error, so a search with only such conditions returns no profiles.

Each profile returned carries:

| Field | Description |
| --- | --- |
| `match_score` | How alike the profile and the values are, from 0 to 1. This is the score of the highest-priority rule that agreed. A rule that disagrees doesn't lower it. While [**Automatically unify exact-rule matches**]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#automatically-unify-exact-rule-matches) is selected, which is the default, a profile that meets a rule set to **Exact** scores 1, whatever that rule's priority. |
| `score_breakdown` | The score of each rule that had something to compare, keyed by the rule's attribute (its `property_name`), such as `identity_attributes.displayName`. |

Profiles are returned highest score first. `threshold` is the lowest score returned. When you leave it out, the organization's review threshold is used, 0.75 unless the organization [changed it]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#review-threshold). A `threshold` that isn't a number returns a `400` error. The automatic unification threshold plays no part in a search.

### Combine similarity and exact values

Pass both `fuzzyFilter` and `filter` to return only the profiles that are close on the `fuzzyFilter` values and meet every `filter` condition exactly:

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=<attribute> eq <value>' \
        --data-urlencode 'filter=<attribute> <operator> <value>' \
        --data-urlencode 'consentCategoryId=<consent_category_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=identity_attributes.displayName eq Emilie Johnson' \
        --data-urlencode 'filter=traits.interests co espresso' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "790a22f5-075a-4063-a480-148912fd9f55",
              "meta": {
                "created_at": "2026-12-07T17:18:27.151609Z",
                "updated_at": "2026-12-07T17:18:42.457627Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/790a22f5-075a-4063-a480-148912fd9f55"
              },
              "merged_from": [
                {
                  "profile_id": "fc6319fd-b679-4a98-be8d-cc453d346c04",
                  "reason": "Name tolerant"
                },
                {
                  "profile_id": "5fb13cbb-1c62-4a54-9e47-7b2de00c3f9a",
                  "reason": "Name tolerant"
                }
              ],
              "match_score": 0.9,
              "score_breakdown": {
                "identity_attributes.displayName": 0.9
              }
            }
          ]
        }
        ```

## Choose what is returned

Each profile in a search result carries `profile_id`, `user_id`, `meta` and `merged_from`. Name the other fields you need in `attributes`, separated by commas. A scope returns every attribute, and `<scope>.<attribute>` returns one:

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=<attribute> <operator> <value>' \
        --data-urlencode 'attributes=<scope>,<scope>.<attribute>' \
        --data-urlencode 'consentCategoryId=<consent_category_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'filter=identity_attributes.emailaddress eq john.smith@gmail.com' \
        --data-urlencode 'attributes=identity_attributes,traits.loyalty_tier' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "profiles": [
            {
              "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:29.598418Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "identity_attributes": {
                "emailaddress": "john.smith@gmail.com",
                "givenname": "John",
                "lastname": "Smith",
                "mobile": "+15125550142",
                "username": "john.smith"
              },
              "traits": {
                "loyalty_tier": "gold"
              },
              "merged_from": [
                {
                  "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
                  "reason": "system:user_id_match"
                },
                {
                  "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
                  "reason": "system:user_id_match"
                }
              ]
            }
          ]
        }
        ```

### Results filtered by consent

A search returns only what the calling application can read when it fetches a single profile. An application listed in the organization's `system_applications` setting gets full profiles. Any other application gets, for each profile, the attributes that the profile consented to share. Without `consentCategoryId`, those attributes are only the identity attributes, which the mandatory consent category covers. Pass the IDs of other consent categories in `consentCategoryId`, repeated or separated by commas. This also applies to the application's own application data. The application gets it only when a category that you pass covers it, and the profile consented to that category.

A condition selects a profile only by a value that the application can read on that profile. The search drops the other profiles from the page, so a page can hold fewer profiles than `page_size` even when `next_cursor` points to more.

## Page through results

| Parameter | Description |
| --- | --- |
| `page_size` | Profiles per page, 5 by default and 200 at most. A negative value or a value that isn't a number returns a `400` error. |
| `cursor` | The `next_cursor` or `previous_cursor` of the previous page, to fetch the page after or before it. A cursor that isn't valid returns a `400` error. |

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'page_size=<number>' \
        --data-urlencode 'cursor=<next_cursor>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'page_size=2' \
        --data-urlencode 'cursor=MjAyNi0xMi0wN1QxNzoyOTozNy4zNjQwNTNafGM3YjhiYTMwLTI5YmUtNGQ4Yy05ODk1LTc4N2QxYzBmODM0ZnxuZXh0'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 2,
            "page_size": 2,
            "next_cursor": "MjAyNi0xMi0wN1QxNzoxODo0NC42MjUyMjlafGQ4ZDQ2YmZiLTljZDktNGEyZS1iZTBmLWVlMGJiNDE2OTRlZXxuZXh0",
            "previous_cursor": "MjAyNi0xMi0wN1QxNzoyOToxNy4zNDMxOTVafGMzN2IwZWIyLWQxODItNDU0Ny05N2FhLTc5ZjgzMDZkOTNhMnxwcmV2"
          },
          "profiles": [
            {
              "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:29.598418Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "merged_from": [
                {
                  "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
                  "reason": "system:user_id_match"
                },
                {
                  "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
                  "reason": "system:user_id_match"
                }
              ]
            }
          ]
        }
        ```

The sample response is shortened to one of the two profiles on the page. The first page has only `next_cursor`. A page that has no page after it has no `next_cursor`.

A similarity search returns a single page of the best matches. It has no cursors, so raise `page_size` to see more.

## Related

- [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching)
- [Customer Data Directory API]({{base_path}}/apis/customer-data-directory-rest-api/)

{% endif %}
