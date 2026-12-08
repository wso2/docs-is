{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Manage profiles

A profile holds the data that the {{ cd_name }} (CDD) collects about one person. View, find, and delete the profiles of your organization from the **Customer Data** page in the Console. Your applications create and update profiles through the [CDD API]({{base_path}}/apis/customer-data-directory-rest-api/). For how profiles work, see [Profiles]({{base_path}}/guides/customer-data/concepts/profiles).

To use the API, [get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service profile management API**. In a [child organization]({{base_path}}/guides/customer-data/concepts/organizations), use the `internal_org_cds_*` form of each scope, such as `internal_org_cds_profile_view`. Each request on this page names the scope that it needs.

## View profiles

{% set steps %}

1. On the Console, go to **Customer Data**.
2. The **Profiles** list shows each profile of your organization with its **Profile Type**: **Temporary**, **Permanent**, or **Unified**. **Unified Profiles** shows the profiles merged into it.
3. To find a profile, search the list by its profile ID.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    List profiles with `GET /profiles`. To filter the list or to page through it, see [Find profiles](#find-profiles).

## Find profiles

For exact filtering, similarity search, returned attributes, and pagination, see [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/).

- <span id="search-by-exact-values"></span>[Search by exact values]({{base_path}}/guides/customer-data/profiles/search-profiles/#search-by-exact-values)
- <span id="filter-on-complex-attributes-and-application-data"></span>[Filter on complex attributes and application data]({{base_path}}/guides/customer-data/profiles/search-profiles/#filter-on-complex-attributes-and-application-data)
- <span id="search-by-similarity"></span>[Search by similarity]({{base_path}}/guides/customer-data/profiles/search-profiles/#search-by-similarity)
- <span id="combine-similarity-and-exact-values"></span>[Combine similarity and exact values]({{base_path}}/guides/customer-data/profiles/search-profiles/#combine-similarity-and-exact-values)
- <span id="choose-what-is-returned"></span>[Choose what is returned]({{base_path}}/guides/customer-data/profiles/search-profiles/#choose-what-is-returned)
- <span id="results-filtered-by-consent"></span>[Results filtered by consent]({{base_path}}/guides/customer-data/profiles/search-profiles/#results-filtered-by-consent)
- <span id="page-through-results"></span>[Page through results]({{base_path}}/guides/customer-data/profiles/search-profiles/#page-through-results)

## View a profile

{% set steps %}

1. On the Console, go to **Customer Data**, and select a profile in the **Profiles** list.
2. The **General** tab shows the **Profile ID** and the **User ID** of a permanent profile. It also shows the **Created Date**, the **Updated Date**, the **Location** of the profile in the API, and the **Profile Data**.
3. The **Unified Profiles** tab lists the profiles merged into this profile.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    Pass the consent categories whose attributes you need in `consentCategoryId`, and `includeApplicationData=true` to get your application's own application data.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'consentCategoryId=<consent_category_id>' \
            --data-urlencode 'includeApplicationData=true'
            ```

        === "Sample request"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694' \
            --data-urlencode 'includeApplicationData=true'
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
              "application_data": {
                "e7eec862-7d14-4f08-9e3c-3567fc723f90": {
                  "preferred_store": "Austin - Domain Northside"
                }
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

    In the sample, John Smith's permanent profile holds the activity of two temporary profiles, one from each device that he used before he signed in. The traits and the application data are in the response because the profile consented to the **Personalized offers** category that covers them. See [Consent]({{base_path}}/guides/customer-data/concepts/consent). The request needs the `internal_cds_profile_view` scope.

## Create a temporary profile

Your application creates a temporary profile when an anonymous visitor arrives. The response returns the `profile_id` and the `anonymous_profile_tracker`. For the full flow, see the [use cases]({{base_path}}/guides/customer-data/use-cases/).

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
          "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
          "anonymous_profile_tracker": "6d7a9e88-c4d5-4607-8ee3-d3627cb192cc",
          "meta": {
            "created_at": "2026-12-07T17:29:17.060214Z",
            "updated_at": "2026-12-07T17:29:17.060214Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b"
          }
        }
        ```

A new profile returns `201`. If the request carries an active `cds_profile` cookie in its `Cookie` header, the {{ cd_name }} returns the profile of the cookie with `200` and doesn't create a new profile. The request needs the `internal_cds_profile_create` scope.

## Update a profile

Write `traits` or the application's `application_data` to a profile with `PATCH`. Target the scope that the attribute was defined in. See [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes).

!!! abstract ""

    === "Request format"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "traits": {
            "<attribute>": "<value>"
          }
        }'
        ```

    === "Sample request"

        ```curl
        curl -X PATCH \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "traits": {
            "interests": ["running shoes", "outdoor gear"]
          }
        }'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
          "meta": {
            "created_at": "2026-12-07T17:29:17.060214Z",
            "updated_at": "2026-12-07T17:29:17.178096Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b"
          }
        }
        ```

The request needs the `internal_cds_profile_update` scope.

- The identity attributes of a permanent profile come from {{ product_name }}. A request that changes them fails with the `CDS-11018` error code.
- A `PATCH` replaces the value of a multi-valued attribute with the values that you send. The `combine` merge strategy applies only when two profiles merge.

## Link a profile to a user

When a visitor registers or signs in, link their temporary profile to the user with the profile cookie or the link API. See [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user).

## Delete a profile

Deleting a profile also deletes its cookies, application data, and consent records. Deletion is permanent.

{% set steps %}

1. On the Console, go to **Customer Data**, and select a profile in the **Profiles** list.
2. In the **Danger Zone**, select **Delete profile**, and confirm.

{% endset %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X DELETE \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/9cf61f67-27d5-460d-8d8f-495d7e03403e' \
            -H 'Authorization: Bearer <access_token>'
            ```

    A successful request returns `204` with no body. A later request for the profile returns `404` with the `CDS-11001` error code. The request needs the `internal_cds_profile_delete` scope.

Deleting a permanent profile doesn't delete the user in {{ product_name }}. The next time the user's attributes change in {{ product_name }}, the {{ cd_name }} creates a new permanent profile for the user, with a new `profile_id`.

## Related

- [Profiles]({{base_path}}/guides/customer-data/concepts/profiles)
- [Consent]({{base_path}}/guides/customer-data/concepts/consent)
- [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/)
- [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories)
- [Tolerant matching]({{base_path}}/guides/customer-data/concepts/profile-unification/#tolerant-matching)
- [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/)

{% endif %}
