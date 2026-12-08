{% if product_name == "WSO2 Identity Server" and is_version > "7.2.0" %}
{% set cd_name = "Customer Data Directory" %}

# Unify anonymous and registered profiles

This quick start walks you through one complete journey with `curl`. An anonymous visitor browses a patient portal and then registers. At the end, a single profile in the {{ cd_name }} holds both their account details and the activity from before registration.

You run the steps against your own {{ product_name }}, with `curl` from a terminal. Where the {{ product_name }} Console offers the same task, the guide shows the Console steps as well. No sample application is needed. The guide links profiles from your backend with the link API. To link profiles through the browser instead, see [Link profiles at registration]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles/#link-with-the-profile-cookie).

## Scenario

A fictional clinic network runs a patient portal. Visitors browse the services of the network and choose a preferred clinic before they create an account. The clinic network wants that activity on the patient's account after registration, so the portal can show relevant services from the first sign-in. Without unification, the activity stays on a profile that nobody can reach.

The guide follows one visitor, Laura Wilson, through these stages:

| Stage | What happens | Profile state |
| --- | --- | --- |
| 1. Browse anonymously | Laura opens the portal and views services. | A **temporary profile** with no `user_id` holds her service interests and preferred clinic. |
| 2. Register | Laura creates an account. | {{ product_name }} creates the user, and the {{ cd_name }} creates a **permanent profile** with her `user_id` and account details. |
| 3. Link | The portal backend links the temporary profile to Laura's user ID. | The temporary profile gets the `user_id` and merges into the permanent profile. |
| 4. Unified view | The portal reads Laura's profile. | The permanent profile holds her account details and every service interest from before and after registration. |

Registration gives the {{ cd_name }} a deterministic signal, the `user_id`, so this journey needs no [unification rule]({{base_path}}/guides/customer-data/concepts/profile-unification).

!!! note "Use synthetic data"
    The samples in this guide use a fictional person and record only browsing preferences. Don't use real patient data while you follow this guide.

## Before you begin

- [Enable the {{ cd_name }}]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory) for your organization.
- Register a [machine-to-machine (M2M) application]({{base_path}}/guides/applications/register-machine-to-machine-app) to act as the portal backend, and set its access token to a JWT with the `iam-cds` audience. See [Get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token).
- On the **API Authorization** tab of the application, authorize the following scopes:

    | API resource | Scopes |
    | --- | --- |
    | **Customer Data Service profile schema attribute management API** | `internal_cds_profile_schema_create`, `internal_cds_profile_schema_delete` |
    | **Customer Data Service consent category management API** | `internal_cds_consent_category_create`, `internal_cds_consent_category_delete` |
    | **Customer Data Service profile management API** | `internal_cds_profile_create`, `internal_cds_profile_update`, `internal_cds_profile_view`, `internal_cds_profile_link`, `internal_cds_profile_consent_update` |
    | **SCIM2 Users API** | `internal_user_mgt_create`, `internal_user_mgt_delete`. Needed only if you manage the user with the API. |

!!! warning "Use one application for this guide only"
    This guide uses one application for every step so that you can follow it quickly. In production, keep the scopes that manage profile attributes, consent categories, and users away from the application that your customer-facing backend uses. See [Best practices]({{base_path}}/guides/customer-data/best-practices).

As you work through the guide, note the values that the responses return. Later steps use them:

| Placeholder | Where it comes from |
| --- | --- |
| `<access_token>` | [Step 1](#step-1-get-an-access-token) |
| `<category_id>` | [Step 2](#step-2-prepare-the-customer-data-directory) |
| `<temporary_profile_id>` | [Step 3](#step-3-track-the-anonymous-visitor) |
| `<user_id>`, `<permanent_profile_id>` | [Step 4](#step-4-register-the-visitor) |

## Step 1: Get an access token

Exchange the client ID and client secret of the application for an access token. Request every scope that the guide uses.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic <base64(client_id:client_secret)>' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=internal_cds_profile_schema_create internal_cds_profile_schema_delete internal_cds_consent_category_create internal_cds_consent_category_delete internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view internal_cds_profile_link internal_cds_profile_consent_update internal_user_mgt_create internal_user_mgt_delete'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=internal_cds_profile_schema_create internal_cds_profile_schema_delete internal_cds_consent_category_create internal_cds_consent_category_delete internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view internal_cds_profile_link internal_cds_profile_consent_update internal_user_mgt_create internal_user_mgt_delete'
        ```

    === "Sample response"

        ```json
        {
          "access_token": "<JWT access token>",
          "scope": "internal_cds_consent_category_create internal_cds_consent_category_delete internal_cds_profile_consent_update internal_cds_profile_create internal_cds_profile_link internal_cds_profile_schema_create internal_cds_profile_schema_delete internal_cds_profile_update internal_cds_profile_view internal_user_mgt_create internal_user_mgt_delete",
          "token_type": "Bearer",
          "expires_in": 3600
        }
        ```

Check that the `scope` in the response lists every scope that you requested. {{ product_name }} leaves out the scopes that the application isn't authorized for. Send the token in the `Authorization: Bearer <access_token>` header of each request that follows.

## Step 2: Prepare the Customer Data Directory

The {{ cd_name }} stores visitor activity only in the profile attributes that you define, and returns that data only for the consent categories that a profile consented to. Set up both before the first visitor arrives.

1. Define two trait attributes for the activity of the portal.

    - `service_interests` holds the services that the visitor views. It allows multiple values, and its **combine** merge strategy keeps the values of both profiles when they merge.
    - `preferred_clinic` holds one clinic. Its **overwrite** merge strategy keeps the value of the temporary profile, when the temporary profile has one, as the profiles merge.

    === "Console"

        1. On the Console, go to **Customer Data** and select **Profile Attributes**.
        2. Click **Add Profile Attribute**.
        3. In **Attribute**, keep the **Traits** scope and enter `service_interests`. In **Display Name**, enter `Service Interests`. Click **Next**.
        4. Keep **Text** as the **Value Type**. Select **Allow Multiple Values for this attribute**, and set **Merge Strategy** to **Combine**.
        5. Click **Finish**.
        6. Repeat the steps for `preferred_clinic`, with `Preferred Clinic` as the **Display Name**. Keep **Allow Multiple Values for this attribute** cleared and **Overwrite** as the **Merge Strategy**.

        ![The Type and Configuration step of a new profile attribute, with Combine as the merge strategy]({{base_path}}/assets/img/guides/customer-data/unify-qsg-attribute-merge-strategy.png){: width="auto" style="display: block; margin: 0;"}

    === "API"

        !!! abstract ""

            === "Request format"

                ```curl
                curl -X POST \
                '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
                -H 'Authorization: Bearer <access_token>' \
                -H 'Content-Type: application/json' \
                -d '[
                  {
                    "attribute_name": "traits.<attribute_name>",
                    "display_name": "<display_name>",
                    "value_type": "<value_type>",
                    "multi_valued": <true|false>,
                    "merge_strategy": "<overwrite|combine>"
                  }
                ]'
                ```

            === "Sample request"

                ```curl
                curl -X POST \
                '{{content.cds.baseUrl}}/cds/api/v1/profile-schema/traits' \
                -H 'Authorization: Bearer <access_token>' \
                -H 'Content-Type: application/json' \
                -d '[
                  {
                    "attribute_name": "traits.service_interests",
                    "display_name": "Service Interests",
                    "value_type": "string",
                    "multi_valued": true,
                    "merge_strategy": "combine"
                  },
                  {
                    "attribute_name": "traits.preferred_clinic",
                    "display_name": "Preferred Clinic",
                    "value_type": "string",
                    "merge_strategy": "overwrite"
                  }
                ]'
                ```

            === "Sample response"

                ```json
                [
                  {
                    "attribute_id": "d8d22249-7307-4fed-af4d-e5c8ab36aff4",
                    "attribute_name": "traits.service_interests",
                    "display_name": "Service Interests",
                    "value_type": "string",
                    "merge_strategy": "combine",
                    "mutability": "readWrite",
                    "multi_valued": true
                  },
                  {
                    "attribute_id": "2fe26dc0-7f67-49d3-89db-5537374b7ebb",
                    "attribute_name": "traits.preferred_clinic",
                    "display_name": "Preferred Clinic",
                    "value_type": "string",
                    "merge_strategy": "overwrite",
                    "mutability": "readWrite"
                  }
                ]
                ```

        A successful request returns `201`. For the other fields of an attribute, see [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes).

2. Create a consent category that covers both attributes. The portal asks visitors to agree to this category before it personalizes their experience.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/consent-categories' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "category_name": "<category_name>",
              "purpose": "<purpose>",
              "attributes": [
                { "attribute_name": "<scope>.<attribute_name>" }
              ]
            }'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/consent-categories' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "category_name": "Personalized services",
              "purpose": "personalization",
              "attributes": [
                { "attribute_name": "traits.service_interests" },
                { "attribute_name": "traits.preferred_clinic" }
              ]
            }'
            ```

        === "Sample response"

            ```json
            {
              "category_name": "Personalized services",
              "category_identifier": "514cac4c-a141-41bf-967e-209266d9b905",
              "purpose": "personalization",
              "attributes": [
                {
                  "scope": "traits",
                  "attribute_name": "traits.service_interests",
                  "attribute_id": ""
                },
                {
                  "scope": "traits",
                  "attribute_name": "traits.preferred_clinic",
                  "attribute_id": ""
                }
              ],
              "is_mandatory": false
            }
            ```

    A successful request returns `201`. Note the `category_identifier`. The guide calls it `<category_id>`.

## Step 3: Track the anonymous visitor

Laura opens the portal without an account. The portal backend creates a temporary profile for her and records what she does.

1. Create a temporary profile.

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
              "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
              "anonymous_profile_tracker": "38b8cda3-8cae-490a-9a3a-cac513ce23a9",
              "meta": {
                "created_at": "2026-12-08T06:47:48.677028Z",
                "updated_at": "2026-12-08T06:47:48.677028Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/e7523887-3f76-4395-ae96-991556fb335a"
              }
            }
            ```

    A new profile returns `201`. Note the `profile_id`. The guide calls it `<temporary_profile_id>`. In a real portal, your backend keeps the `profile_id` in the visitor's session on your server.

2. Record Laura's consent. She agrees to the **Personalized services** category on the portal.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<temporary_profile_id>/consents' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              { "category_identifier": "<category_id>", "is_consented": true }
            ]'
            ```

        === "Sample request"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/e7523887-3f76-4395-ae96-991556fb335a/consents' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              { "category_identifier": "514cac4c-a141-41bf-967e-209266d9b905", "is_consented": true }
            ]'
            ```

        === "Sample response"

            ```json
            [
              {
                "category_identifier": "514cac4c-a141-41bf-967e-209266d9b905",
                "is_consented": true,
                "consented_at": "2026-12-08T06:47:48.907645Z"
              }
            ]
            ```

3. Record Laura's activity. She views two services and chooses a clinic.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<temporary_profile_id>?consentCategoryId=<category_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "service_interests": ["<service>", "<service>"],
                "preferred_clinic": "<clinic>"
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/e7523887-3f76-4395-ae96-991556fb335a?consentCategoryId=514cac4c-a141-41bf-967e-209266d9b905' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "service_interests": ["Wellness checkups", "Nutrition counseling"],
                "preferred_clinic": "Austin - North Lamar Clinic"
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
              "meta": {
                "created_at": "2026-12-08T06:47:48.677028Z",
                "updated_at": "2026-12-08T06:47:49.055529Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/e7523887-3f76-4395-ae96-991556fb335a"
              },
              "traits": {
                "preferred_clinic": "Austin - North Lamar Clinic",
                "service_interests": [
                  "Wellness checkups",
                  "Nutrition counseling"
                ]
              }
            }
            ```

    The response holds the traits because the request names the consented category in `consentCategoryId`. The profile has no `user_id` yet, which marks it as temporary.

    !!! note
        A `PATCH` replaces the whole value of a multi-valued attribute on the same profile. To add a service to the list, send the full list. The **combine** merge strategy applies only when two profiles merge.

To see the temporary profile in the Console, go to **Customer Data** and enter the temporary profile ID in the search box under **Profiles**. The **Profile Type** column shows **Temporary**.

![The temporary profile of Laura in the profile list]({{base_path}}/assets/img/guides/customer-data/unify-qsg-temporary-profile.png){: width="auto" style="display: block; margin: 0;"}

Open the profile and click **View** under **Profile Data** to see the activity that the profile holds.

![The traits of the temporary profile]({{base_path}}/assets/img/guides/customer-data/unify-qsg-temporary-profile-data.png){: width="auto" style="display: block; margin: 0;"}

## Step 4: Register the visitor

Laura creates an account. In a live portal, she uses the {{ product_name }} registration page. In this guide, you create the user from the Console or with the SCIM 2.0 API instead. Either way, {{ product_name }} creates the user, and the {{ cd_name }} creates a permanent profile for the user.

1. Create the user.

    === "Console"

        1. On the Console, go to **User Management** > **Users**.
        2. Click **Add User** and select **Single User**.
        3. Enter the **Username**, **Email**, **First Name**, and **Last Name** of the user.
        4. Select **Set a password for the user**, and enter a password that meets the password policy of your organization.
        5. Click **Next**, then **Save & Continue**, and then **Close**.
        6. On the page of the new user, copy the **User ID**. The guide calls it `<user_id>`.

        ![The Create User wizard with the details of Laura Wilson]({{base_path}}/assets/img/guides/customer-data/unify-qsg-add-user.png){: width="auto" style="display: block; margin: 0;"}

    === "API"

        !!! abstract ""

            === "Request format"

                ```curl
                curl -X POST \
                '{{content.sdkconfig.baseUrl}}/scim2/Users' \
                -H 'Authorization: Bearer <access_token>' \
                -H 'Content-Type: application/scim+json' \
                -d '{
                  "schemas": ["urn:ietf:params:scim:schemas:core:2.0:User"],
                  "userName": "<username>",
                  "password": "<password>",
                  "name": { "givenName": "<first_name>", "familyName": "<last_name>" },
                  "emails": [ { "value": "<email>", "primary": true } ]
                }'
                ```

            === "Sample request"

                ```curl
                curl -X POST \
                '{{content.sdkconfig.baseUrl}}/scim2/Users' \
                -H 'Authorization: Bearer <access_token>' \
                -H 'Content-Type: application/scim+json' \
                -d '{
                  "schemas": ["urn:ietf:params:scim:schemas:core:2.0:User"],
                  "userName": "laura.wilson",
                  "password": "<password>",
                  "name": { "givenName": "Laura", "familyName": "Wilson" },
                  "emails": [ { "value": "laura.wilson@gmail.com", "primary": true } ]
                }'
                ```

            === "Sample response"

                ```json
                {
                  "id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
                  "userName": "laura.wilson",
                  "name": {
                    "givenName": "Laura",
                    "familyName": "Wilson"
                  },
                  "emails": [
                    {
                      "value": "laura.wilson@gmail.com",
                      "primary": true
                    }
                  ],
                  "meta": {
                    "location": "{{content.sdkconfig.baseUrl}}/scim2/Users/ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
                    "resourceType": "User"
                  }
                }
                ```

        A successful request returns `201`. The sample response leaves out some fields. Replace `<password>` with a password that meets the password policy of your organization. Note the `id`. The guide calls it `<user_id>`.

    In a live portal, the `sub` claim of the ID token holds the user ID after the user signs in.

2. Find the permanent profile of the user.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'filter=user_id eq <user_id>'
            ```

        === "Sample request"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'filter=user_id eq ad38cc09-8ac2-48f2-b7c9-7c1afd87e251'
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
                  "profile_id": "7b4404f2-1b51-4d38-8eeb-23aea3210786",
                  "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
                  "meta": {
                    "created_at": "2026-12-08T06:49:43.17774Z",
                    "updated_at": "2026-12-08T06:49:43.17774Z",
                    "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786"
                  }
                }
              ]
            }
            ```

    Note the `profile_id`. The guide calls it `<permanent_profile_id>`. Laura now has two profiles: the temporary profile with her activity, and the permanent profile with her account details.

3. Record Laura's consent on the permanent profile. She confirms the **Personalized services** category when she registers. Consent records stay on the profile that they were recorded on and don't move when profiles merge. See [Consent and merged profiles]({{base_path}}/guides/customer-data/concepts/consent/#consent-and-merged-profiles).

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<permanent_profile_id>/consents' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              { "category_identifier": "<category_id>", "is_consented": true }
            ]'
            ```

        === "Sample request"

            ```curl
            curl -X PUT \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786/consents' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '[
              { "category_identifier": "514cac4c-a141-41bf-967e-209266d9b905", "is_consented": true }
            ]'
            ```

        === "Sample response"

            ```json
            [
              {
                "category_identifier": "514cac4c-a141-41bf-967e-209266d9b905",
                "is_consented": true,
                "consented_at": "2026-12-08T06:49:55.119975Z"
              }
            ]
            ```

4. Record a service that Laura chooses during registration, so that both profiles hold a service interest before they merge.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<permanent_profile_id>?consentCategoryId=<category_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "service_interests": ["<service>"]
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786?consentCategoryId=514cac4c-a141-41bf-967e-209266d9b905' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "service_interests": ["Telehealth visits"]
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "7b4404f2-1b51-4d38-8eeb-23aea3210786",
              "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
              "meta": {
                "created_at": "2026-12-08T06:49:43.17774Z",
                "updated_at": "2026-12-08T06:49:55.259511Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786"
              },
              "identity_attributes": {
                "emailaddress": "laura.wilson@gmail.com",
                "givenname": "Laura",
                "lastname": "Wilson",
                "username": "laura.wilson"
              },
              "traits": {
                "service_interests": [
                  "Telehealth visits"
                ]
              }
            }
            ```

    The `identity_attributes` come from Laura's user account in {{ product_name }}.

## Step 5: Link the temporary profile to the user

The portal backend now tells the {{ cd_name }} that the temporary profile belongs to Laura. Send the temporary profile ID from the visitor's session and the user ID.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "profile_id": "<temporary_profile_id>",
          "user_id": "<user_id>"
        }'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
          "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251"
        }'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
          "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251"
        }
        ```

A successful request returns `200`. The temporary profile now carries Laura's `user_id`. The {{ cd_name }} then merges the profiles that share the `user_id` in the background, so the merge can finish shortly after the response.

## Step 6: Verify the unified profile

1. Get the temporary profile. Repeat the request until the response has the `merged_to` field.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<temporary_profile_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/e7523887-3f76-4395-ae96-991556fb335a' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
              "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
              "meta": {
                "created_at": "2026-12-08T06:49:43.17774Z",
                "updated_at": "2026-12-08T06:49:55.259511Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786"
              },
              "identity_attributes": {
                "emailaddress": "laura.wilson@gmail.com",
                "givenname": "Laura",
                "lastname": "Wilson",
                "username": "laura.wilson"
              },
              "merged_to": {
                "profile_id": "7b4404f2-1b51-4d38-8eeb-23aea3210786",
                "reason": "system:user_id_match"
              }
            }
            ```

    `merged_to.profile_id` points to the permanent profile, and `system:user_id_match` shows that the profiles merged because they share the `user_id`. A request for a merged profile returns the data of the permanent profile, and `meta.location` points to the permanent profile. Use the permanent profile ID for Laura from now on.

2. Get the permanent profile through the consent category.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<permanent_profile_id>' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'consentCategoryId=<category_id>'
            ```

        === "Sample request"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'consentCategoryId=514cac4c-a141-41bf-967e-209266d9b905'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "7b4404f2-1b51-4d38-8eeb-23aea3210786",
              "user_id": "ad38cc09-8ac2-48f2-b7c9-7c1afd87e251",
              "meta": {
                "created_at": "2026-12-08T06:49:43.17774Z",
                "updated_at": "2026-12-08T06:49:55.259511Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/7b4404f2-1b51-4d38-8eeb-23aea3210786"
              },
              "identity_attributes": {
                "emailaddress": "laura.wilson@gmail.com",
                "givenname": "Laura",
                "lastname": "Wilson",
                "username": "laura.wilson"
              },
              "traits": {
                "preferred_clinic": "Austin - North Lamar Clinic",
                "service_interests": [
                  "Telehealth visits",
                  "Wellness checkups",
                  "Nutrition counseling"
                ]
              },
              "merged_from": [
                {
                  "profile_id": "e7523887-3f76-4395-ae96-991556fb335a",
                  "reason": "system:user_id_match"
                }
              ]
            }
            ```

To check the result in the Console, go to **Customer Data**, enter the permanent profile ID in the search box under **Profiles**, and open the profile. The **Unified Profiles** tab lists the temporary profile, with `system:user_id_match` as the **Unification Rule involved**.

![The temporary profile listed in the Unified Profiles tab of the permanent profile]({{base_path}}/assets/img/guides/customer-data/unify-qsg-unified-profiles.png){: width="auto" style="display: block; margin: 0;"}

On the **General** tab, click **View** under **Profile Data** to see the data of the unified profile.

![The unified profile data with the identity attributes, the combined traits, and merged_from]({{base_path}}/assets/img/guides/customer-data/unify-qsg-permanent-profile-data.png){: width="auto" style="display: block; margin: 0;"}

Laura's permanent profile now gives the portal one view of her:

| Data | Before the link | After the link |
| --- | --- | --- |
| Account details (`identity_attributes`) | Permanent profile only | Permanent profile |
| `service_interests` | `Wellness checkups` and `Nutrition counseling` on the temporary profile, `Telehealth visits` on the permanent profile | All three values on the permanent profile, from the **combine** strategy |
| `preferred_clinic` | `Austin - North Lamar Clinic` on the temporary profile | `Austin - North Lamar Clinic` on the permanent profile |
| Profile references | None | `merged_from` on the permanent profile, `merged_to` on the temporary profile |

## Troubleshoot

| Symptom | Cause and fix |
| --- | --- |
| `401` with the `CDS-10002` error code | The token isn't a JWT, or its audience doesn't include `iam-cds`. See [Get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token). |
| `403` with the `CDS-10003` error code | The token doesn't carry the scope that the request needs. Authorize the scope for the application and request a new token. |
| The response has no `traits` | The request doesn't pass a consented category in `consentCategoryId`, or the profile hasn't consented to the category. Record the consent on the profile ID that you read. |
| The link returns `409` with the `CDS-11017` error code | The temporary profile already belongs to a different user. Create a new temporary profile for the visitor. |
| The link returns `404` with the `CDS-11019` error code | {{ product_name }} has no user with the `user_id` that you sent. Check the user ID. |
| The link returns `404` with the `CDS-11001` error code | No profile has the `profile_id` that you sent. Check the temporary profile ID. |
| The temporary profile has no `merged_to` field | The merge hasn't finished yet. Repeat the request after a moment. If the user had no permanent profile when you linked, the temporary profile becomes the permanent profile and keeps its own ID. |

## Clean up

Remove the data that you created in this guide.

1. Delete the user. The {{ cd_name }} also deletes the permanent profile of the user and the profile that merged into it.

    === "Console"

        On the Console, go to **User Management** > **Users** and select the user. Under **Danger Zone**, click **Delete User**, select **Please confirm your action.**, and click **Confirm**.

    === "API"

        ```curl
        curl -X DELETE \
        '{{content.sdkconfig.baseUrl}}/scim2/Users/<user_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

        A successful request returns `204`.

2. Delete the consent category with `DELETE /cds/api/v1/consent-categories/<category_id>`. A successful request returns `204`. See [Delete a consent category]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/#delete-a-consent-category).

3. Delete the two attributes.

    === "Console"

        On the Console, go to **Customer Data** > **Profile Attributes** and select the attribute. Under **Danger Zone**, click **Delete Attribute**, select **Please confirm the deletion.**, and click **Confirm**. Repeat for the other attribute.

    === "API"

        Send `DELETE /cds/api/v1/profile-schema/traits/<attribute_id>` for each attribute, with the `attribute_id` values from [Step 2](#step-2-prepare-the-customer-data-directory). A successful request returns `204`. See [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes).

After you delete an attribute, the {{ cd_name }} removes its values from the profiles in the background. Until the removal finishes, a request that creates an attribute with the same name returns `409` with the `CDS-13007` error code. Wait a few minutes before you run this guide again.

## Next steps

- [Link profiles at registration]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles): link with the profile cookie, and remove the cookie at sign-out.
- [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/accumulate-data-across-devices): unify the activity of a user from more than one device.
- [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories) and [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent): manage consent categories and the consent records of profiles.
- [Best practices]({{base_path}}/guides/customer-data/best-practices): secure your {{ cd_name }} integration for production.

{% endif %}
