{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Match profiles with similar details

This use case checks whether a patient already has a profile before a clinic creates a new one, when the patient books without signing in.

A clinic lets patients book appointments on its website as guests, without a patient portal account. Each booking creates a temporary profile. When a patient books again, they might type their details slightly differently. Before your backend creates the profile for the new booking, it runs a similarity search. If the search finds a likely match, the {{ cd_name }} sends the pair to the review queue, and staff decide whether to merge the two profiles or keep them apart.

1. The patient books an appointment as a guest. Your backend searches for profiles with a similar name and email address.
2. If the search finds no match, your backend creates a profile for the booking, and nothing else happens.
3. If the search finds a likely match, your backend flags the appointment for the front desk, and creates a profile for the booking.
4. **Tolerant** unification rules on the name and the email address find the existing profile, and the {{ cd_name }} adds the pair to the review queue.
5. At the visit, staff confirm the patient's identity. If it's the same patient, they merge the profiles. If it's a different patient, they reject the match, and the profiles stay apart.

Merging the profiles of two different patients is a safety risk. In this use case, a match never merges on its own: a person decides.

!!! note
    Keep clinical data out of the {{ cd_name }}. Store only the details that you need to recognize a patient, such as their name and contact details. Keep appointments, diagnoses, and other health records in your clinical systems.

## Configure

{% if product_name == "WSO2 Identity Server" %}
Make sure [tolerant matching is turned on]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching/#turn-tolerant-matching-on) in your deployment. The `deployment.yaml` shipped with the {{ cd_name }} turns it on.
{% endif %}

1. [Create a unification rule]({{base_path}}/guides/customer-data/guides/manage-unification-rules/#create-a-rule) on the email address of the patient, for example the `emailaddress` identity attribute. Set **What this attribute holds** to **Email address**, and set the matching method to **Tolerant**. An attribute can have only one rule, so if an **Exact** rule on the email address already exists, [edit it]({{base_path}}/guides/customer-data/guides/manage-unification-rules/#edit-a-rule) instead.
2. Create a second unification rule on the name of the patient, for example the `displayName` identity attribute. Set **What this attribute holds** to **Name**, and set the matching method to **Tolerant**.
3. Go to **Customer Data**, select **Settings** → **Profile unification**, select **Always require administrator approval**, and select **Update**. See [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence).

A similarity search compares only the attributes that active rules use, so the same two rules decide both the search and the review.

{% if product_name == "WSO2 Identity Server" %}
See [Search by similarity]({{base_path}}/guides/customer-data/guides/search-profiles/#search-by-similarity).
{% endif %}

## Implement

Make the {{ cd_name }} calls from the clinic's backend.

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
        -d 'scope=internal_cds_profile_create internal_cds_profile_view'
        ```

    === "Sample response"

        ```json
        {
          "access_token": "<JWT access token>",
          "scope": "internal_cds_profile_create internal_cds_profile_view",
          "token_type": "Bearer",
          "expires_in": 3600
        }
        ```

{% if product_name == "WSO2 Identity Server" %}
To list and decide review tasks from your backend, as in steps 4 and 5, also authorize the **Customer Data Service identity resolution API**. Request its `internal_cds_identity_resolution_view` and `internal_cds_identity_resolution_update` scopes.
{% endif %}

**2. Search for an existing patient.** When the patient submits the booking form, pass the name and the email address from the form as `fuzzyFilter`. Repeat `fuzzyFilter` for each attribute.

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=<attribute> eq <value_from_the_form>' \
        --data-urlencode 'fuzzyFilter=<attribute> eq <value_from_the_form>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=identity_attributes.displayName eq Danial Lee' \
        --data-urlencode 'fuzzyFilter=identity_attributes.emailaddress eq daniel.lee@gmial.com'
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
              "profile_id": "0a08e925-ce1e-4977-9be1-5c1d931bbb90",
              "meta": {
                "created_at": "2026-12-08T05:20:43.723526Z",
                "updated_at": "2026-12-08T05:20:43.723526Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/0a08e925-ce1e-4977-9be1-5c1d931bbb90"
              },
              "match_score": 0.9,
              "score_breakdown": {
                "identity_attributes.displayName": 0.9333333333333333,
                "identity_attributes.emailaddress": 0.9
              }
            }
          ]
        }
        ```

{% endif %}

In the sample, Daniel Lee booked a check-up as a guest last month with the name `Daniel Lee` and the email address `daniel.lee@gmail.com`. Today he books a follow-up and types `Danial Lee` and `daniel.lee@gmial.com`. The search finds the profile of the first booking. Both the name and the email address are close, so the appointment is flagged as a possible returning patient. The request needs the `internal_cds_profile_view` scope.

Profiles come back highest score first, down to the review threshold of the organization. When the search returns no profiles, there's no likely match. Create the profile as in step 3, and skip the rest of the steps.

A search result isn't proof of identity. Use it only to prepare the front desk. Don't write the booking to the `profile_id` that the search returns, and don't link the booking to that profile's `user_id`.

**3. Create a profile for the booking.** Send the values from the booking form in the body of the create request. The {{ cd_name }} evaluates the new profile against your unification rules. Store the `profile_id` with the appointment.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "identity_attributes": {
            "displayName": "<name_from_the_form>",
            "emailaddress": "<email_from_the_form>"
          }
        }'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "identity_attributes": {
            "displayName": "Danial Lee",
            "emailaddress": "daniel.lee@gmial.com"
          }
        }'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "44c535f3-1d7b-4633-a0ef-704b173a8246",
          "anonymous_profile_tracker": "2b0accde-924c-4e8e-ab8d-0a291c03f21b",
          "meta": {
            "created_at": "2026-12-08T05:20:56.354912Z",
            "updated_at": "2026-12-08T05:20:56.354912Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/44c535f3-1d7b-4633-a0ef-704b173a8246"
          },
          "identity_attributes": {
            "displayName": "Danial Lee",
            "emailaddress": "daniel.lee@gmial.com"
          }
        }
        ```

The request needs the `internal_cds_profile_create` scope.

**4. The pair is sent for review.** The tolerant rules find the profile of the first booking, and the {{ cd_name }} adds the pair to the review queue. Nothing merges until staff approve it.

{% if product_name == "WSO2 Identity Server" %}
To see the pair, list the review tasks for the new profile.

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
        --data-urlencode 'profile_id=44c535f3-1d7b-4633-a0ef-704b173a8246'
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
              "id": "16473414-1f34-4167-a67c-b4fa036f3204",
              "incoming_profile_id": "44c535f3-1d7b-4633-a0ef-704b173a8246",
              "candidate_profile_id": "0a08e925-ce1e-4977-9be1-5c1d931bbb90",
              "status": "PENDING",
              "score_breakdown": {
                "identity_attributes.displayName": 0.9333333333333333,
                "identity_attributes.emailaddress": 0.9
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
                    "score": 0.9,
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
                    "score": 0.9333333333333333,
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
              "created_at": "2026-12-08T05:20:56Z"
            }
          ]
        }
        ```

In the sample, the task shows the same scores as the search. The reason `BELOW_AUTO_MERGE_THRESHOLD` shows that the values aren't identical. The sample response is shortened to the two rules that agree. The request needs the `internal_cds_identity_resolution_view` scope.
{% endif %}

**5. Staff review the match.** When the patient arrives, staff verify their identity, for example with a photo ID, and decide.

1. On the Console, go to **Customer Data** and select **Review Tasks**.
2. Expand the row of the booking profile to see the evidence: the names and email addresses of both profiles, and what each rule scored.
3. Select **Merge** if it's the same patient, or **Reject** if it isn't.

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

    === "Sample request (merge)"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/16473414-1f34-4167-a67c-b4fa036f3204/resolve' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "decision": "APPROVED",
          "notes": "Same patient: identity confirmed at the front desk"
        }'
        ```

    === "Sample response (merge)"

        ```json
        {
          "message": "Review task 16473414-1f34-4167-a67c-b4fa036f3204 approved",
          "status": "success"
        }
        ```

    === "Sample request (reject)"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/8eb56c9a-db82-4743-8ee0-c42f11bbff77/resolve' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "decision": "REJECTED",
          "notes": "Different patient: date of birth and address differ"
        }'
        ```

    === "Sample response (reject)"

        ```json
        {
          "message": "Review task 8eb56c9a-db82-4743-8ee0-c42f11bbff77 rejected",
          "status": "success"
        }
        ```

`APPROVED` is **Merge** and `REJECTED` is **Reject**. The request needs the `internal_cds_identity_resolution_update` scope.
{% endif %}

See [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches).

**6. The booking joins the patient's profile.** After staff merge the pair, get the booking profile. Both profiles are temporary, so the {{ cd_name }} creates a new profile and merges both into it. The `merged_to` field gives that profile and the rule that matched the pair.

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
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/44c535f3-1d7b-4633-a0ef-704b173a8246' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "44c535f3-1d7b-4633-a0ef-704b173a8246",
          "meta": {
            "created_at": "2026-12-08T05:20:43.723526Z",
            "updated_at": "2026-12-08T05:21:07.185521Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/cffcdfd2-d3bf-4956-bd75-e2d7ca0510d1"
          },
          "identity_attributes": {
            "displayName": "Danial Lee",
            "emailaddress": "daniel.lee@gmial.com"
          },
          "merged_to": {
            "profile_id": "cffcdfd2-d3bf-4956-bd75-e2d7ca0510d1",
            "reason": "Email tolerant"
          }
        }
        ```

Reading the booking profile now returns the merged profile `cffcdfd2-d3bf-4956-bd75-e2d7ca0510d1`, whose `merged_from` field lists both bookings. The request needs the `internal_cds_profile_view` scope.

The [merge strategy]({{base_path}}/guides/customer-data/concepts/profile-attributes/#merge-strategies) of each attribute decides which value the merged profile keeps. With the default `overwrite` strategy, the newer value wins, so in the sample the merged profile holds the misspelled name and email address from the second booking. When the patient later registers or signs in to the patient portal, link the profile to their account. The identity attributes of the account then take precedence. See [Link profiles to users]({{base_path}}/guides/customer-data/use-cases/#link-profiles-to-users).

## When the match is a different patient

A similar name doesn't mean the same patient. Suppose a different patient, also named Daniel Lee, books with the email address `dlee.denver@gmail.com`. The search in step 2 still returns the merged profile, because the names agree.{% if product_name == "WSO2 Identity Server" %} Its `score_breakdown` shows that the email addresses don't:

```json
"match_score": 0.9333333333333333,
"score_breakdown": {
  "identity_attributes.displayName": 0.9333333333333333,
  "identity_attributes.emailaddress": 0.19999999999999996
}
```

{% endif %}

When your backend creates the profile for this booking, the {{ cd_name }} still sends the pair for review. The email addresses disagree, and a name alone doesn't identify a patient. Staff check the patient's identity and select **Reject**. The two profiles stay separate, and the pair is recorded as two different people. See [What a rejection remembers]({{base_path}}/guides/customer-data/guides/review-profile-matches/#what-a-rejection-remembers).

{% if product_name == "WSO2 Identity Server" %}
The review task gives the reasons `CONFLICTING_EVIDENCE` and `WEAK_SOLE_EVIDENCE`.
{% endif %}

!!! warning
    - The {{ cd_name }} has no request that merges two profiles directly. Profiles merge only through your unification rules, review decisions, or a shared user ID.
    - Keep search results on your server. A result can hold another patient's details, such as their user ID and email address. Don't show results to the person filling in the form.

{% endif %}
