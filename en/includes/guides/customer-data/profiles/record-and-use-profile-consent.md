{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Record and use profile consent

Record a user's consent choices, inspect those records, and read the profile through the categories the user consented to. For the filtering rules, see [Consent]({{base_path}}/guides/customer-data/concepts/consent/).

## Before you begin

- [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/) for your backend. Authorize the **Customer Data Service profile management API** for the scopes each request names.
- [Define the consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/) and keep their identifiers. In a child organization, use the root organization's categories, a token issued for the child organization, and the corresponding `internal_org_cds_*` scopes.

The samples record the consent of the customer John Smith for the **Personalized offers** category defined in [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/).

## Record the consent of a profile

When a user agrees to or withdraws from a category, record it on their profile. `PUT` replaces all the consent records of the profile with the ones that you send, so send every category that the user decided on. Set `is_consented` to `false` for a category that the user withdrew from.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X PUT \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>/consents' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '[
          { "category_identifier": "<category_id>", "is_consented": <true|false> }
        ]'
        ```

    === "Sample request"

        ```curl
        curl -X PUT \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2/consents' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '[
          { "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694", "is_consented": true }
        ]'
        ```

    === "Sample response"

        ```json
        [
          {
            "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694",
            "is_consented": true,
            "consented_at": "2026-12-07T17:29:29.474531Z"
          }
        ]
        ```

The response holds the consent records of the profile after the change. The {{ cd_name }} rejects the request if it names:

- a category that your organization doesn't define, with a `400` and the `CDS-14001` error code.
- the Identity Data category, with a `403` and the `CDS-14006` error code.

The request needs the `internal_cds_profile_consent_update` scope. A consent opens profile data to every application that asks for the category, so give this scope only to the application that records the user's choice.

Consent records stay on the profile that they were recorded on. Record consent on the profile ID that your application reads. See [Consent and merged profiles]({{base_path}}/guides/customer-data/concepts/consent#consent-and-merged-profiles).

## View the consent of a profile

!!! abstract ""

    === "Request format"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>/consents' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2/consents' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample response"

        ```json
        [
          {
            "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694",
            "is_consented": true,
            "consented_at": "2026-12-07T17:29:29.474531Z"
          }
        ]
        ```

A new profile has no records, and the response is `[]`. A category without a record counts as not consented. The request needs the `internal_cds_profile_consent_view` scope.

## Read a profile through a consent category

To read the attributes of a category, pass its ID in the `consentCategoryId` query parameter. Pass more than one ID repeated or separated by commas. The response always holds the identity attributes, and adds the attributes of each requested category that the profile consented to.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X GET -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'consentCategoryId=<category_id>'
        ```

    === "Sample request"

        ```curl
        curl -X GET -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694'
        ```

    === "Sample response"

        ```json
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
            "interests": ["running shoes", "outdoor gear", "trail running"],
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
        ```

John Smith consented to **Personalized offers**, so the response holds its `traits.interests` and `traits.loyalty_tier`. For an application that isn't listed in `system_applications`, the same request without `consentCategoryId` returns only the identity attributes. Applications listed in `system_applications` bypass consent filtering.

To read the application data that a category covers, also pass `includeApplicationData=true`. An application reads only its own application data. [Finding profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/) takes `consentCategoryId` too. For the full rules, see [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile).

## Related

- [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/)
- [Consent]({{base_path}}/guides/customer-data/concepts/consent/)
- [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/)

{% endif %}
