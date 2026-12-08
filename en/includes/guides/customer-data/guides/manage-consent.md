{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Manage consent

Consent decides which profile attributes an application can read. To use it, you define consent categories for your organization, record which categories each profile consented to, and then read profiles through those categories. For how consent works, see [Consent]({{base_path}}/guides/customer-data/concepts/consent).

You manage consent with the {% if product_name == "WSO2 Identity Server" %}[{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/){% else %}{{ cd_name }} API{% endif %}. The Console doesn't list consent categories.

The requests need an [access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) for an M2M application. Authorize the **Customer Data Service consent category management API** for managing consent categories, and the **Customer Data Service profile management API** for the consent records and the profiles. Each request on this page names the scope that it needs.

{% if product_name == "WSO2 Identity Server" %}
The samples on this page define a **Personalized offers** category for a retail application, and record the consent of the customer John Smith.
{% endif %}

## Create a consent category

Send the name, the purpose, and the attributes of the category. For the fields and the rules for attributes, see [Consent categories]({{base_path}}/guides/customer-data/concepts/consent#consent-categories).

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "category_name": "<category_name>",
          "purpose": "<profiling|personalization|destination>",
          "destinations": ["<destination>"],
          "attributes": [
            { "attribute_name": "<scope>.<attribute_name>" },
            { "attribute_name": "application_data.<attribute_name>", "application_identifier": "<application_id>" }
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
          "category_name": "Personalized offers",
          "purpose": "personalization",
          "attributes": [
            { "attribute_name": "traits.interests" },
            { "attribute_name": "traits.loyalty_tier" }
          ]
        }'
        ```

    === "Sample response"

        ```json
        {
          "category_name": "Personalized offers",
          "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694",
          "purpose": "personalization",
          "attributes": [
            {
              "scope": "traits",
              "attribute_name": "traits.interests",
              "attribute_id": ""
            },
            {
              "scope": "traits",
              "attribute_name": "traits.loyalty_tier",
              "attribute_id": ""
            }
          ],
          "is_mandatory": false
        }
        ```
{% endif %}

A successful request returns `201` with the category. Use its `category_identifier` in `consentCategoryId` and in the consent records of profiles. The request needs the `internal_cds_consent_category_create` scope.

## View the consent categories

The list includes the mandatory **Identity Data** category, with `"is_mandatory": true`.

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request"

        ```curl
        curl -X GET \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample response"

        ```json
        [
          {
            "category_name": "Identity Data",
            "category_identifier": "d1c902c3-9d05-42c3-9c63-87ce0189edc0",
            "purpose": "profiling",
            "attributes": [
              {
                "scope": "identityAttributes",
                "attribute_name": "identity_attributes.emailaddress",
                "attribute_id": ""
              }
            ],
            "is_mandatory": true
          },
          {
            "category_name": "Personalized offers",
            "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694",
            "purpose": "personalization",
            "attributes": [
              {
                "scope": "application_data",
                "attribute_name": "application_data.preferred_store",
                "attribute_id": "",
                "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90"
              },
              {
                "scope": "traits",
                "attribute_name": "traits.interests",
                "attribute_id": ""
              },
              {
                "scope": "traits",
                "attribute_name": "traits.loyalty_tier",
                "attribute_id": ""
              }
            ],
            "is_mandatory": false
          }
        ]
        ```
{% endif %}

{% if product_name == "WSO2 Identity Server" %}
The sample response is shortened to one attribute of the Identity Data category, which lists every identity attribute.
{% endif %}
To get one category, call `GET /consent-categories/<category_id>`. It returns the category object on its own. Both requests need the `internal_cds_consent_category_view` scope.

## Update a consent category

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -X PUT \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories/<category_id>' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "category_name": "<category_name>",
          "purpose": "<profiling|personalization|destination>",
          "attributes": [
            { "attribute_name": "<scope>.<attribute_name>" }
          ]
        }'
        ```

    === "Sample request"

        ```curl
        curl -X PUT \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories/c7604f2d-7f9f-4224-b7d1-388fab6de694' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "category_name": "Personalized offers",
          "purpose": "personalization",
          "attributes": [
            { "attribute_name": "traits.interests" },
            { "attribute_name": "traits.loyalty_tier" },
            {
              "attribute_name": "application_data.preferred_store",
              "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90"
            }
          ]
        }'
        ```

    === "Sample response"

        ```json
        {
          "category_name": "Personalized offers",
          "category_identifier": "c7604f2d-7f9f-4224-b7d1-388fab6de694",
          "purpose": "personalization",
          "attributes": [
            {
              "attribute_name": "traits.interests",
              "attribute_id": ""
            },
            {
              "attribute_name": "traits.loyalty_tier",
              "attribute_id": ""
            },
            {
              "attribute_name": "application_data.preferred_store",
              "attribute_id": "",
              "application_identifier": "e7eec862-7d14-4f08-9e3c-3567fc723f90"
            }
          ],
          "is_mandatory": false
        }
        ```
{% endif %}

`PUT` replaces the whole category. Fields that you leave out, such as `destinations` or `attributes`, are removed. The request needs the `internal_cds_consent_category_update` scope. You can't update the Identity Data category: the {{ cd_name }} returns a `403` with the `CDS-14006` error code.

## Delete a consent category

{% if product_name == "WSO2 Identity Server" %}
!!! abstract ""

    === "Request format"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories/<category_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/consent-categories/cc370ce4-37c0-4a9d-9ed2-a443426aed47' \
        -H 'Authorization: Bearer <access_token>'
        ```
{% endif %}

A successful request returns `204` with no body. The {{ cd_name }} also deletes the consent records of every profile for the category. The request needs the `internal_cds_consent_category_delete` scope. You can't delete the Identity Data category.

## Record the consent of a profile

When a user agrees to or withdraws from a category, record it on their profile. `PUT` replaces all the consent records of the profile with the ones that you send, so send every category that the user decided on. Set `is_consented` to `false` for a category that the user withdrew from.

{% if product_name == "WSO2 Identity Server" %}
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
{% endif %}

The response holds the consent records of the profile after the change. The {{ cd_name }} rejects the request if it names:

- a category that your organization doesn't define, with a `400` and the `CDS-14001` error code.
- the Identity Data category, with a `403` and the `CDS-14006` error code.

The request needs the `internal_cds_profile_consent_update` scope. A consent opens profile data to every application that asks for the category, so give this scope only to the application that records the user's choice.

Consent records stay on the profile that they were recorded on. Record consent on the profile ID that your application reads. See [Consent and merged profiles]({{base_path}}/guides/customer-data/concepts/consent#consent-and-merged-profiles).

## View the consent of a profile

{% if product_name == "WSO2 Identity Server" %}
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
{% endif %}

A new profile has no records, and the response is `[]`. A category without a record counts as not consented. The request needs the `internal_cds_profile_consent_view` scope.

## Read a profile through a consent category

To read the attributes of a category, pass its ID in the `consentCategoryId` query parameter. Pass more than one ID repeated or separated by commas. The response always holds the identity attributes, and adds the attributes of each requested category that the profile consented to.

{% if product_name == "WSO2 Identity Server" %}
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

John Smith consented to **Personalized offers**, so the response holds its `traits.interests` and `traits.loyalty_tier`. Without `consentCategoryId`, the same request returns only the identity attributes.
{% endif %}

To read the application data that a category covers, also pass `includeApplicationData=true`. An application reads only its own application data.{% if product_name == "WSO2 Identity Server" %} [Searching profiles]({{base_path}}/guides/customer-data/guides/search-profiles) takes `consentCategoryId` too.{% endif %} For the full rules, see [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile).

## Related

- [Consent]({{base_path}}/guides/customer-data/concepts/consent) — consent categories, the Identity Data category, and how consent filters a profile.
- [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes) — the attributes that a category covers.
{% if product_name == "WSO2 Identity Server" %}
- [Search profiles]({{base_path}}/guides/customer-data/guides/search-profiles)
{% endif %}
{% endif %}
