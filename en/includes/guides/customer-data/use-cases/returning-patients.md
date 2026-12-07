{% if product_name == "WSO2 Identity Server" and is_version > "7.2.0" %}
{% set cd_name = "Customer Data Directory" %}

# Detect returning patients at intake

This use case keeps a clinic from creating a second record for a patient that it has seen before, when the patient doesn't sign in.

A returning patient books an appointment on the clinic's website without signing in to the patient portal. The intake form asks for their name and email address. The patient types their name with a typo, and gives a different email address from the one on their record. Your backend searches the {{ cd_name }} for a patient record with similar values, and creates a profile for the intake with the values from the form. A **tolerant** unification rule recognizes the similar name, and the {{ cd_name }} sends the pair to the review queue. Staff confirm the patient's identity and merge the intake into the record.

1. The patient fills in the intake form without signing in.
2. Your backend searches for profiles with a similar name, and finds the patient's record.
3. Your backend creates a profile for the intake, with the values from the form.
4. Only the tolerant name rule agrees, so the {{ cd_name }} adds the pair to the review queue instead of merging the profiles.
5. Staff verify the patient's identity at the front desk, and merge the intake profile into the patient's record.

Merging the records of two different patients is a safety risk. In this use case, a near match never merges on its own: a person decides.

!!! note
    Keep clinical data out of the {{ cd_name }}. Store only the details that you need to recognize a patient, such as their name and contact details, and keep diagnoses, treatments, and other health records in your clinical systems.

## Configure

1. Make sure [tolerant matching is turned on]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching/#turn-tolerant-matching-on) in your deployment. The `deployment.yaml` shipped with the {{ cd_name }} turns it on.
2. [Create a unification rule]({{base_path}}/guides/customer-data/guides/manage-unification-rules) on the name of the patient, for example the `displayName` identity attribute. Set **How it is matched** to **Tolerant**, and **What this attribute holds** to **Name**. A similarity search compares only the attributes that active rules use.
3. Keep the [review threshold]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) at or below the scores that you want staff to review. The default is 0.75.

!!! warning "Shared email addresses"
    Members of a family often share an email address. With an **Exact** email rule and [Automatically unify exact-rule matches]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#automatically-unify-exact-rule-matches) selected, which is the default, an intake profile that holds the email address of a family member's record merges into that record automatically. For patient records, consider clearing **Automatically unify exact-rule matches**, so that these matches go to the review queue too.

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

**2. Search for the patient's record.** Pass the name from the intake form as `fuzzyFilter`.

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=<attribute> eq <value_from_the_form>'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'fuzzyFilter=identity_attributes.displayName eq Micheal Brown'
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
              "profile_id": "a3526f65-e56c-44d0-9c16-64bb9b7fbc07",
              "user_id": "23a6421f-7629-4161-8cc1-05ef53361d47",
              "meta": {
                "created_at": "2026-12-07T18:11:45.597762Z",
                "updated_at": "2026-12-07T18:11:45.597762Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/a3526f65-e56c-44d0-9c16-64bb9b7fbc07"
              },
              "merged_from": [
                {
                  "profile_id": "8fe9cc51-9f17-49ca-b5df-77d4a4ecaa81",
                  "reason": "system:user_id_match"
                }
              ],
              "match_score": 0.9714285714285714,
              "score_breakdown": {
                "identity_attributes.displayName": 0.9714285714285714
              }
            }
          ]
        }
        ```

In the sample, the patient typed `Micheal Brown`. The search finds the record of Michael Brown, a registered patient, with a score of 0.97. Profiles come back highest score first, down to the review threshold of the organization. Pass `threshold` to change the lowest score returned. For the request parameters, see [Search by similarity]({{base_path}}/guides/customer-data/guides/search-profiles/#search-by-similarity). The request needs the `internal_cds_profile_view` scope.

Use the result to prepare the front desk, for example to flag the appointment as a possible returning patient. A search result isn't proof of identity, so don't link the intake to the record's `user_id`.

**3. Create a profile for the intake.** Send the values from the form in the body of the create request. The {{ cd_name }} evaluates the new profile against your unification rules.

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
            "displayName": "Micheal Brown",
            "emailaddress": "mbrown.denver@gmail.com"
          }
        }'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "2ad4c62c-1610-4e7f-9da6-236c3422272f",
          "anonymous_profile_tracker": "c1a1fc98-539f-420a-859b-df4c492da261",
          "meta": {
            "created_at": "2026-12-07T18:12:18.764821Z",
            "updated_at": "2026-12-07T18:12:18.764821Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/2ad4c62c-1610-4e7f-9da6-236c3422272f"
          },
          "identity_attributes": {
            "displayName": "Micheal Brown",
            "emailaddress": "mbrown.denver@gmail.com"
          }
        }
        ```

Store the `profile_id` with the appointment. The request needs the `internal_cds_profile_create` scope.

In the sample, the **Name tolerant** rule agrees with the patient's record, and the **Email exact** rule disagrees, because the patient gave a different email address. The {{ cd_name }} doesn't merge the profiles. It adds the pair to the review queue with the reasons `WEAK_SOLE_EVIDENCE` and `CONFLICTING_EVIDENCE`.

**4. Staff review the match.** When the patient arrives, staff verify their identity, for example with a photo ID, and decide.

1. On the Console, go to **Customer Data** and select **Review Tasks**.
2. Expand the row of the intake profile to see the evidence: the name that agrees, and the email address that doesn't.
3. Select **Merge** if it's the same patient, or **Reject** if it isn't.

To review matches from your own tools instead, use the review API. See [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches).

**5. The intake joins the patient's record.** After staff merge the pair, get the intake profile. Its `merged_to` field gives the patient's record and the rule that matched it.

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
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/2ad4c62c-1610-4e7f-9da6-236c3422272f' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "2ad4c62c-1610-4e7f-9da6-236c3422272f",
          "user_id": "23a6421f-7629-4161-8cc1-05ef53361d47",
          "meta": {
            "created_at": "2026-12-07T18:11:45.597762Z",
            "updated_at": "2026-12-07T18:11:45.597762Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/a3526f65-e56c-44d0-9c16-64bb9b7fbc07"
          },
          "identity_attributes": {
            "displayName": "Michael Brown",
            "emailaddress": "michael.brown@gmail.com",
            "givenname": "Michael",
            "lastname": "Brown",
            "mobile": "+17205550186",
            "username": "michael.brown"
          },
          "merged_to": {
            "profile_id": "a3526f65-e56c-44d0-9c16-64bb9b7fbc07",
            "reason": "Name tolerant"
          }
        }
        ```

Reading the intake profile now returns the patient's record, with the `user_id` of Michael Brown's account. The record keeps the identity attributes of his account, so the misspelled name and the email address from the form don't replace them. The request needs the `internal_cds_profile_view` scope.

If staff reject the match, the intake profile stays separate. When the patient later registers or signs in, link the intake profile to their account. See [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend).

!!! warning
    - A search result isn't proof of identity. Don't link an intake profile to the `user_id` of a profile that the search returned. Link it only after the patient signs in, or let staff merge it after they verify the patient's identity.
    - Keep search results on your server. When you request attributes, a result can hold another patient's details, such as their user ID, email address, and username. Don't show results to the person filling in the form.
    - The {{ cd_name }} has no request that merges two profiles directly. Profiles merge only through your unification rules, review decisions, or a shared user ID.

{% endif %}
