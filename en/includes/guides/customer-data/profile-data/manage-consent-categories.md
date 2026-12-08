{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

<span id="manage-consent"></span>

# Manage consent categories

Define consent categories for your organization, then [record profile consent and read permitted attributes]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/). Consent decides which profile attributes an application can read. For how consent works, see [Consent]({{base_path}}/guides/customer-data/concepts/consent).

You manage consent with the [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/). The Console doesn't list consent categories.

The requests need an [access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token) for an M2M application. Authorize the **Customer Data Service consent category management API** for managing consent categories, and the **Customer Data Service profile management API** for the consent records and the profiles. Each request on this page names the scope that it needs.

The samples on this page define a **Personalized offers** category for a retail application. To record the consent of the customer John Smith, see [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/).

## Before you begin

Create, update, and delete categories in the root organization. Child organizations use its categories and cannot change them. See [Consent in organizations]({{base_path}}/guides/customer-data/concepts/consent/#consent-in-organizations).

## Create a consent category

Send the name, the purpose, and the attributes of the category. For the fields and the rules for attributes, see [Consent categories]({{base_path}}/guides/customer-data/concepts/consent#consent-categories).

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

A successful request returns `201` with the category. Use its `category_identifier` in `consentCategoryId` and in the consent records of profiles. The request needs the `internal_cds_consent_category_create` scope.

## View the consent categories

The list includes the mandatory **Identity Data** category, with `"is_mandatory": true`.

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

The sample response is shortened to one attribute of the Identity Data category, which lists every identity attribute.
To get one category, call `GET /consent-categories/<category_id>`. It returns the category object on its own. Both requests need the `internal_cds_consent_category_view` scope.

## Update a consent category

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

`PUT` replaces the whole category. Fields that you leave out, such as `destinations` or `attributes`, are removed. The request needs the `internal_cds_consent_category_update` scope. You can't update the Identity Data category: the {{ cd_name }} returns a `403` with the `CDS-14006` error code.

## Delete a consent category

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

A successful request returns `204` with no body. The {{ cd_name }} also deletes the consent records of every profile for the category. The request needs the `internal_cds_consent_category_delete` scope. You can't delete the Identity Data category.

## Record and use profile consent

Profile consent operations are documented in [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/).

- <span id="record-the-consent-of-a-profile"></span>[Record the consent of a profile]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/#record-the-consent-of-a-profile)
- <span id="view-the-consent-of-a-profile"></span>[View the consent of a profile]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/#view-the-consent-of-a-profile)
- <span id="read-a-profile-through-a-consent-category"></span>[Read a profile through a consent category]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/#read-a-profile-through-a-consent-category)

## Related

- [Consent]({{base_path}}/guides/customer-data/concepts/consent) — consent categories, the Identity Data category, and how consent filters a profile.
- [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes) — the attributes that a category covers.
- [Find profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/)
{% endif %}
