{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Stitch user profiles across websites

Lead stitching brings a person's anonymous activity together across **separate applications or domains**, before they ever create an account. It works by matching on a shared identifier such as their email address.

A prospective customer interacts anonymously with one of your applications and provides an identifier. For example, an email address in a download form, without signing up. Later they do the same on a different application or domain, providing the same identifier. Because both applications feed the same {{ cd_name }} tenant, a **unification rule** recognizes the shared identifier. An administrator confirms the match, and the separate anonymous profiles merge into a single lead profile.

1. The lead interacts anonymously with application A and provides their email. A temporary profile is created, carrying that email.
2. The lead interacts anonymously with application B and provides the same email. A separate temporary profile is created, carrying the same email.
3. A unification rule matching on the email recognizes the two profiles as a likely match, and sends the pair to the review queue.
4. An administrator approves the match, and the two profiles merge into one lead profile, no sign-in required.
5. When the lead later signs up or signs in to a central application with the same email, the already unified profile is surfaced.

!!! warning "Review every match on an identifier that applications write"

    The lead types the email, and your applications write it to the profile. {{ product_name }} hasn't verified it. A temporary profile that matches on such a value can also merge into the **permanent profile** of the user who owns that email, and its data is then copied into that user's profile. So this use case selects **Always require administrator approval**, and an administrator confirms every match. See [Customer data best practices]({{base_path}}/guides/customer-data/guides/best-practices).

!!! note

    Unlike [unifying anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/self-registration) and [accumulating data across multiple devices]({{base_path}}/guides/customer-data/use-cases/cross-device), which merge profiles by the `user_id` assigned at sign-in, this scenario stitches profiles **before an account exists**, so it relies on a unification rule matching a shared attribute.

{% if product_name == "WSO2 Identity Server" %}
    To stitch profiles whose values differ by a typo or a spelling variation, see [Stitch profiles with similar values](#stitch-profiles-with-similar-values).
{% endif %}

## Configure

This use case is driven by a **unification rule** that you define from the Console.

<!-- vale WSO2-IAM.TooWordy = NO -->
1. Make sure the shared identifier is defined as a [profile attribute]({{base_path}}/guides/customer-data/guides/manage-profile-attributes) — for example the `emailaddress` identity attribute — and that every application writes it to the profile.
2. Go to **Customer Data**, select **Unification Rules**, and click **Add Unification Rule**.
3. Set a **Rule Name**, and set the **Attribute** to the shared identifier — for example the `emailaddress` identity attribute.
4. Set **How it is matched** to **Exact**, and **What this attribute holds** to the kind of identifier, for example **Email address**.
5. Set a **Priority**, and select **Enable this rule immediately**.
6. Click **Create Rule**.
7. Select **Settings** → **Profile unification**, select **Always require administrator approval**, and select **Update**. See [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence).
<!-- vale WSO2-IAM.TooWordy = YES -->

When two profiles share the same value for the match attribute, the service sends the pair for review. For the concepts and the full field reference, see [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) and [Manage unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules).

## Implement

Make the {{ cd_name }} calls from each application's backend. Every touch point creates its own temporary profile and writes the shared identifier to it; the unification rule finds the match, and an administrator confirms it.

**1. Get an access token.** Exchange your M2M application's credentials for a token. The token must be a JWT with the `iam-cds` audience. To set up the application, see [Get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token).

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic <base64(client_id:client_secret)>' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=<space_separated_scopes>'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view'
        ```

    === "Sample response"

        ```json
        {
          "access_token": "<JWT access token>",
          "scope": "internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view",
          "token_type": "Bearer",
          "expires_in": 3600
        }
        ```

{% if product_name == "WSO2 Identity Server" %}
To list and decide review tasks from your backend, as in steps 4 and 5, also authorize the **Customer Data Service identity resolution API**. Request its `internal_cds_identity_resolution_view` and `internal_cds_identity_resolution_update` scopes.
{% endif %}

**2. Create a temporary profile at each touch point.** When an anonymous lead interacts with an application, create a profile for them. The response returns the `profile_id` and the `anonymous_profile_tracker`. Store both values in the session on your server. If you use the [profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie), your backend also sets the `cds_profile` cookie in that browser.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{}'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{}'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "57a0324a-ede9-4022-aeb1-6dedbd5460f2",
          "anonymous_profile_tracker": "9b7de125-ee9a-4263-9c37-b9be9c519dee",
          "meta": {
            "created_at": "2026-12-08T04:38:32.401045Z",
            "updated_at": "2026-12-08T04:38:32.401045Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/57a0324a-ede9-4022-aeb1-6dedbd5460f2"
          }
        }
        ```

**3. Write the shared identifier and activity.** Write the identifier the unification rule matches on — here, the email — to the profile, along with any activity you capture. Write it to the **same attribute the rule keys on**, for example `identity_attributes.emailaddress`.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "identity_attributes": {
            "emailaddress": "<email>"
          }
        }'
        ```

    === "Sample request"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/57a0324a-ede9-4022-aeb1-6dedbd5460f2' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "identity_attributes": {
            "emailaddress": "megan.clark@gmail.com"
          }
        }'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "57a0324a-ede9-4022-aeb1-6dedbd5460f2",
          "meta": {
            "created_at": "2026-12-08T04:38:32.401045Z",
            "updated_at": "2026-12-08T04:38:32.505164Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/57a0324a-ede9-4022-aeb1-6dedbd5460f2"
          },
          "identity_attributes": {
            "emailaddress": "megan.clark@gmail.com"
          }
        }
        ```

!!! note
    The {{ cd_name }} doesn't match on placeholder values, such as email addresses at reserved domains like `example.com`, or role addresses like `info@` and `support@`. Profiles that share only such a value are never stitched.{% if product_name == "WSO2 Identity Server" %} See [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching).{% endif %}

**4. The pair is sent for review.** Each time a profile is created or updated, the service evaluates it against the active unification rules. When two profiles share the same value for the rule's match attribute, the service adds the pair to the review queue. Nothing merges until an administrator approves it.

{% if product_name == "WSO2 Identity Server" %}
To see the pair, list the review tasks for the newer profile.

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'profile_id=<profile_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'profile_id=95a2be4c-ad4e-42bb-9bde-94f95e3a8618'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "tasks": [
            {
              "id": "76669231-b97f-409e-a92e-5bedb3c6232d",
              "incoming_profile_id": "95a2be4c-ad4e-42bb-9bde-94f95e3a8618",
              "candidate_profile_id": "57a0324a-ede9-4022-aeb1-6dedbd5460f2",
              "status": "PENDING",
              "score_breakdown": {
                "identity_attributes.emailaddress": 1
              },
              "explanation": {
                "rules": [
                  {
                    "rule_id": "45d7538b-655e-446e-9f08-8091c4beee77",
                    "rule_name": "Email exact",
                    "property_name": "identity_attributes.emailaddress",
                    "attribute_type": "EMAIL",
                    "unification_method": "deterministic",
                    "priority": 1,
                    "match_strength": "HIGH",
                    "mismatch_strength": "LOW",
                    "score": 1,
                    "verdict": "AGREE",
                    "primary": true
                  }
                ],
                "reasons": [
                  {
                    "code": "AUTO_MERGE_DISABLED"
                  }
                ]
              },
              "created_at": "2026-12-08T04:38:35Z"
            }
          ]
        }
        ```

In the sample, the two emails match exactly and score 1. The reason `AUTO_MERGE_DISABLED` shows that the pair was held for review because **Always require administrator approval** is selected. The sample response is shortened to the rule that agrees. The request needs the `internal_cds_identity_resolution_view` scope.
{% endif %}

**5. Review the match.** An administrator decides whether the two profiles belong to the same person.

1. On the Console, go to **Customer Data** and select **Review Tasks**.
2. Expand the row of the profile to see the evidence: the values that both profiles hold, and what each rule scored.
3. Select **Merge** if it's the same person, or **Reject** if it isn't.

{% if product_name == "WSO2 Identity Server" %}
To review matches from your own tools instead, use the review API.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/<task_id>/resolve' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "decision": "<APPROVED|REJECTED>",
          "notes": "<notes>"
        }'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/76669231-b97f-409e-a92e-5bedb3c6232d/resolve' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "decision": "APPROVED",
          "notes": "Same lead: webinar and newsletter sign-ups"
        }'
        ```

    === "Sample response"

        ```json
        {
          "message": "Review task 76669231-b97f-409e-a92e-5bedb3c6232d approved",
          "status": "success"
        }
        ```

`APPROVED` is **Merge** and `REJECTED` is **Reject**. The request needs the `internal_cds_identity_resolution_update` scope.
{% endif %}

If the match is rejected, the two profiles stay separate, and the pair is recorded as two different people. See [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches).

**6. The profiles are stitched.** Both profiles are temporary, so the service creates a new lead profile and merges both into it. To see the result, get either of the original profiles. Its `merged_to` field gives the lead profile and the rule that stitched it.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/57a0324a-ede9-4022-aeb1-6dedbd5460f2' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "57a0324a-ede9-4022-aeb1-6dedbd5460f2",
          "meta": {
            "created_at": "2026-12-08T04:38:32.401045Z",
            "updated_at": "2026-12-08T04:38:47.494614Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/7717e1f4-3b2d-4846-8cd3-13037bbd7222"
          },
          "identity_attributes": {
            "emailaddress": "megan.clark@gmail.com"
          },
          "merged_to": {
            "profile_id": "7717e1f4-3b2d-4846-8cd3-13037bbd7222",
            "reason": "Email exact"
          }
        }
        ```

In the sample, Megan Clark gave the same email address at a webinar sign-up and later in a newsletter form. After an administrator approved the match, the two temporary profiles were stitched by the **Email exact** rule into the lead profile `7717e1f4-3b2d-4846-8cd3-13037bbd7222`.

**7. Surface the unified profile at sign-in.** When the lead later registers or signs in to a central application with the same email, the profile is already unified. Link the temporary profile of that browser to the user, with the profile cookie or with the link API. See [Link with the profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie) and [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend). The `user_id` from that link continues to unify any further profiles for that person.

{% if product_name == "WSO2 Identity Server" %}

## Stitch profiles with similar values

An **Exact** rule stitches profiles only when they hold the same value. A lead who types their email address with a typo on one application, or whose name is spelled differently on another, stays split across two profiles. A **Tolerant** rule, also called fuzzy matching, also finds profiles whose values differ by a typo or a spelling variation. These near matches go to the review queue too, and an administrator decides.

1. The lead interacts anonymously with application A and provides their name and email, with a typo in the email. A temporary profile is created.
2. The lead interacts anonymously with application B and provides their name, spelled differently, and the correct email. A separate temporary profile is created.
3. Tolerant rules on the name and the email recognize the similar values, and send the pair for review.
4. An administrator approves the match, and the two profiles are merged into one lead profile.

For example, a prospective patient signs up for a newsletter on a health information website, and later books an appointment as a guest on a clinic website. Merging the profiles of two different patients is a safety risk, so a person confirms every match.

### Configure tolerant rules

<!-- vale WSO2-IAM.TooWordy = NO -->
1. Make sure [tolerant matching is turned on]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching/#turn-tolerant-matching-on) in your deployment. The `deployment.yaml` shipped with the {{ cd_name }} turns it on.
2. Set **How it is matched** to **Tolerant** for the rule on the shared identifier, for example the `emailaddress` identity attribute. An attribute can have only one rule, so [edit the rule]({{base_path}}/guides/customer-data/guides/manage-unification-rules/#edit-a-rule) that you created in [Configure](#configure) instead of adding a second one. Profiles with identical values still match, as before.
3. Add a second rule on the name of the lead, for example the `displayName` identity attribute. Set **How it is matched** to **Tolerant**, and **What this attribute holds** to **Name**. A tolerant match on a name alone is never stitched automatically, because two different people can have nearly the same name. The name rule only adds evidence to the email rule.
4. Keep **Always require administrator approval** selected, as in [Configure](#configure). Near matches that score at or above the review threshold, 0.75 by default, go to the review queue. Lower-scoring pairs are ignored. See [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#review-threshold).
<!-- vale WSO2-IAM.TooWordy = YES -->

To see how each kind of value is compared, see [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching/#how-values-are-compared).

### Implement tolerant matching

**1. Create a temporary profile at each touch point.** Create the profiles and write the identifiers as in steps 1 to 3 of [Implement](#implement). Write the name as well as the email, each to the **same attribute its rule keys on**. In the samples that follow, the two applications wrote these values:

| Application | `identity_attributes.displayName` | `identity_attributes.emailaddress` |
| --- | --- | --- |
| Application A, a newsletter sign-up | `Olivia Martinez` | `olivia.martinez@gmial.com` |
| Application B, a guest booking | `Olivia Martines` | `olivia.martinez@gmail.com` |

**2. The pair is sent for review.** Both tolerant rules agree, and the service adds the pair to the review queue, as in step 4 of [Implement](#implement).

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'profile_id=<profile_id>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'profile_id=6de0db22-c7d8-4510-a413-d6e3eb5b69ad'
        ```

    === "Sample response"

        ```json
        {
          "pagination": {
            "count": 1,
            "page_size": 5
          },
          "tasks": [
            {
              "id": "bcd14a60-6a9b-41c3-b97b-f9ad4098a948",
              "incoming_profile_id": "6de0db22-c7d8-4510-a413-d6e3eb5b69ad",
              "candidate_profile_id": "b821a12a-6f14-4669-adfd-6f0a95f42670",
              "status": "PENDING",
              "score_breakdown": {
                "identity_attributes.displayName": 0.95,
                "identity_attributes.emailaddress": 0.9333333333333333
              },
              "explanation": {
                "rules": [
                  {
                    "rule_id": "3f9a6c1e-8d2b-4e57-a0c4-71b5e2d98f36",
                    "rule_name": "Email tolerant",
                    "property_name": "identity_attributes.emailaddress",
                    "attribute_type": "EMAIL",
                    "unification_method": "fuzzy",
                    "priority": 1,
                    "match_strength": "HIGH",
                    "mismatch_strength": "LOW",
                    "score": 0.9333333333333333,
                    "verdict": "AGREE",
                    "primary": true
                  },
                  {
                    "rule_id": "e0b2c8f3-a873-4a6e-a6d6-d9428902a39c",
                    "rule_name": "Name tolerant",
                    "property_name": "identity_attributes.displayName",
                    "attribute_type": "NAME",
                    "unification_method": "fuzzy",
                    "priority": 2,
                    "match_strength": "LOW",
                    "mismatch_strength": "MEDIUM",
                    "score": 0.95,
                    "verdict": "AGREE"
                  }
                ],
                "reasons": [
                  {
                    "code": "BELOW_AUTO_MERGE_THRESHOLD",
                    "rule_ids": ["3f9a6c1e-8d2b-4e57-a0c4-71b5e2d98f36"],
                    "threshold": 1
                  }
                ]
              },
              "created_at": "2026-12-08T04:24:04Z"
            }
          ]
        }
        ```

In the sample, the emails score 0.93 and the names score 0.95. The reason `BELOW_AUTO_MERGE_THRESHOLD` shows that the values aren't identical. A near match gives this reason even when **Always require administrator approval** is selected. The sample response is shortened to the two rules that agree.
{% endif %}

**3. Review the match and link the profile.** Review the match, and link the profile at sign-in, as in steps 5 to 7 of [Implement](#implement). For example, the administrator might confirm the email with the lead before selecting **Merge**.

When two profiles merge, the [merge strategy]({{base_path}}/guides/customer-data/concepts/profile-attributes/#merge-strategies) of each attribute decides which value the lead profile keeps. With the default `overwrite` strategy, the newer value wins. In the sample, that's the corrected email, but also the misspelled name from application B. When the lead signs in, the name and email of their account take precedence, because the permanent profile takes its identity attributes from {{ product_name }}. The values typed on the applications fill only the attributes that the account has no value for.

!!! note
    Keep clinical data out of the {{ cd_name }}. Store only the details that you need to recognize a person, such as their name and contact details, and keep health records in your clinical systems.

{% endif %}

{% endif %}
