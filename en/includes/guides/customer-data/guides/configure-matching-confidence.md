{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}

# Configure matching confidence

Configure when matching profiles require administrator review or can be unified automatically. Match scores range from 0 to 1, with higher scores indicating greater similarity.

<!-- vale WSO2-IAM.NoInformalAbbreviations = NO -->
{% if product_name == "WSO2 Identity Server" %}
To use the API, [get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service config management API**. Each request on this page names the scope that it needs.
{% endif %}
<!-- vale WSO2-IAM.NoInformalAbbreviations = YES -->

{% set steps %}

Manage these settings from the **Customer Data** page in the Console, under **Settings** → **Profile unification**. Select **Update** to save your changes.

{% if product_name == "WSO2 Identity Server" %}
![Profile unification settings]({{base_path}}/assets/img/guides/customer-data/matching-confidence.png){: width="auto" style="display: block; margin: 0;"}
{% else %}
<!-- Placeholder: add the Asgardeo screenshot assets/img/guides/customer-data/matching-confidence.png -->
{% endif %}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **Read the settings**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/config' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/config' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "cds_enabled": true,
              "system_applications": [
                "ab48a9c3-e4e2-49e4-96bd-0c1f56b8e4c5"
              ],
              "auto_merge_enabled": true,
              "auto_merge_threshold": 0,
              "manual_review_threshold": 0,
              "deterministic_match_decisive": true,
              "temporary_profile_retention_days": 90,
              "temporary_profile_cleanup_interval_days": 30
            }
            ```

    **Change the settings**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/config' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "auto_merge_enabled": <true|false>,
              "auto_merge_threshold": <score>,
              "deterministic_match_decisive": <true|false>,
              "manual_review_threshold": <score>
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/config' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "auto_merge_enabled": true,
              "auto_merge_threshold": 0.95,
              "deterministic_match_decisive": true,
              "manual_review_threshold": 0.8
            }'
            ```

        === "Sample response"

            ```json
            {
              "cds_enabled": true,
              "system_applications": [
                "ab48a9c3-e4e2-49e4-96bd-0c1f56b8e4c5"
              ],
              "auto_merge_enabled": true,
              "auto_merge_threshold": 0.95,
              "manual_review_threshold": 0.8,
              "deterministic_match_decisive": true,
              "temporary_profile_retention_days": 90,
              "temporary_profile_cleanup_interval_days": 30
            }
            ```

    The response holds every setting of the organization, after the change. In the sample response of `GET /config`, both thresholds are `0`, so the defaults of 1.00 and 0.75 apply.

    | Setting | Field |
    | --- | --- |
    | **Always require administrator approval** or **Automatically unify high-confidence matches** | `auto_merge_enabled`: `false` or `true`. |
    | [Automatic unification threshold](#automatic-unification-threshold) | `auto_merge_threshold` |
    | [Automatically unify exact-rule matches](#automatically-unify-exact-rule-matches) | `deterministic_match_decisive` |
    | [Review threshold](#review-threshold) | `manual_review_threshold` |

    Only the fields in the body change. A threshold outside the limits described on this page returns a `400` with the `CDS-16002` error code. Read the current values with `GET /config`. A threshold of `0` means that the default applies, and sending `0` sets a threshold back to its default. Changing them needs the `internal_cds_admin_config_update` scope, and reading them `internal_cds_admin_config_view`.
{% else %}
{{ steps }}
{% endif %}

By default, **Automatically unify high-confidence matches** and **Automatically unify exact-rule matches** are selected. The default automatic unification threshold is 1.00, and the default review threshold is 0.75. These defaults apply until you change the settings. They also apply when the settings of the organization can't be read.

A child organization uses its root organization's settings and can't change them.

## Automatic unification

Choose one of the following:

| Option | Effect |
| --- | --- |
| **Always require administrator approval** | Matches at or above the review threshold are sent for administrator review instead of being unified. |
| **Automatically unify high-confidence matches** | Profiles are unified automatically when their match score reaches the configured threshold. |

When **Automatically unify high-confidence matches** is selected, two more settings appear.

### Automatic unification threshold

Profiles scoring from this value up to 1.00 are unified without review. At 1.00, only profiles with a perfect score are unified. Set it with the slider or by entering a value. It must be at least 0.01 above the review threshold, so the slider and the input stop there.

### Automatically unify exact-rule matches

Selected by default. Profiles are unified immediately when an exact-match rule is satisfied, whatever that rule's priority. The other rules are not taken into consideration.

Clear it to let the other rules object: two profiles sharing an email address but holding different dates of birth are then sent for review instead of being unified. Tolerant rules are unaffected by this setting. Clearing it only ever moves a decision from automatic to an administrator; nothing is unified with it cleared that would not have been unified with it selected.

!!! note
    A unique identifier is conclusive on its own, with or without this setting. When a unique-identifier rule is the highest-priority rule that agrees, and its values match exactly, the profiles are unified straight away. A different date of birth does not hold that pair back for review.

Both settings are hidden while **Always require administrator approval** is selected, and their saved values are kept.

## Administrator review

Matches that are not unified automatically can be sent to an administrator, who approves or rejects them. See [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches).

### Review threshold

Profiles scoring from this value up to 1.00 are sent for review unless they qualify for automatic unification. No action is taken on lower-scoring profiles. Set it with the slider or by entering a value. The slider and the input stop just below the automatic unification threshold and just above 0.30.

The review threshold has to sit at least 0.01 below the automatic unification threshold, even while **Always require administrator approval** is selected. A match held back from automatic unification is scored just below that threshold, and it still has to be high enough to be sent for review.

The review threshold also cannot be set too low. This is the bar a rule has to clear to count as agreeing. A low value lets barely related values decide whether profiles are unified.

### Why a match above the threshold can go to review

A match that reaches the automatic unification threshold is still sent for review when the other rules give a reason to doubt it:

- A rule on an attribute that blocks a merge disagrees, such as a different date of birth.
- Most of the other rules that can compare the two profiles disagree.
- Only one rule agrees, and its attribute doesn't identify a person on its own, such as a name. A rule on **Other** set to **Tolerant** counts as such a rule unless it's your highest-priority rule.
- Only one rule agrees, and 50 or more profiles in the organization share the matched value.

These checks don't apply when the highest-priority rule that agrees is a unique identifier that matches exactly. They also don't apply when an **Exact** rule agrees while **Automatically unify exact-rule matches** is selected. See [how rules are evaluated]({{base_path}}/guides/customer-data/concepts/unification-rules#how-rules-are-evaluated).

## How matches will be handled

A bar shows how the score range from 0 to 1 is divided by the current settings, with a legend giving the exact values. It updates as you change the settings, before you save them.

For example, with a review threshold of 0.64 and an automatic unification threshold of 1.00:

| Score | Outcome |
| --- | --- |
| Below 0.64 | No action |
| 0.64 to below 1.00 | Administrator review |
| 1.00 | Automatic unification |

With **Always require administrator approval** selected, only the first two outcomes appear. No action is taken on scores below the review threshold. Scores from the review threshold up to 1.00 are sent for review.

When **Automatically unify exact-rule matches** is selected, exact-rule matches are automatically unified and other rules will not be considered.

## Other settings on this page

The **Settings** page also has these sections:

- **Allowed origins** — the browser origins of your organization's apps that call the Customer Data Directory, such as a web app that uses the SDK. These origins apply only to requests for your organization, and add to the origins allowed for every organization, such as the Console. Your sub-organizations use the same origins. Enter each origin as `scheme://host[:port]`, without a path, a trailing slash, or a wildcard.
- **Applications with full profile access** — the applications allowed to access all the customer data on a profile. The list shows **Console** by default.
- **Temporary profile retention** — temporary profiles that haven't been updated for the **Retention period** are deleted automatically. The **Cleanup interval** sets how often the cleanup runs. The defaults are 90 days and 30 days. The cleanup never deletes profiles that belong to a user or that are merged with another profile.

{% if product_name == "WSO2 Identity Server" %}
Through the API, these settings are the `cors_allowed_origins`, `system_applications`, `temporary_profile_retention_days`, and `temporary_profile_cleanup_interval_days` fields of `/config`. Each retention setting is a whole number of days, at least 1.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/config' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "cors_allowed_origins": ["<scheme>://<host>[:<port>]"],
          "system_applications": ["<application_id>"],
          "temporary_profile_retention_days": <days>,
          "temporary_profile_cleanup_interval_days": <days>
        }'
        ```

    === "Sample request"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/config' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "cors_allowed_origins": ["https://shop.example.com"],
          "temporary_profile_retention_days": 60,
          "temporary_profile_cleanup_interval_days": 7
        }'
        ```

    === "Sample response"

        ```json
        {
          "cds_enabled": true,
          "system_applications": [
            "ab48a9c3-e4e2-49e4-96bd-0c1f56b8e4c5"
          ],
          "auto_merge_enabled": true,
          "auto_merge_threshold": 0.95,
          "manual_review_threshold": 0.8,
          "deterministic_match_decisive": true,
          "cors_allowed_origins": [
            "https://shop.example.com"
          ],
          "temporary_profile_retention_days": 60,
          "temporary_profile_cleanup_interval_days": 7
        }
        ```

Only the fields in the body change. `system_applications` replaces the whole list, so include every application that keeps full profile access, such as the Console. Changing these settings needs the `internal_cds_admin_config_update` scope.
{% endif %}

## Related

- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) — how a match score is arrived at.
- [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches) — decide on the pairs these settings hold back.
- [Customer data best practices]({{base_path}}/guides/customer-data/guides/best-practices) — choose settings that keep values you don't trust from unifying profiles.
{% endif %}
