{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Set up API access

Your backend and your administration tools call the [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/) with an access token of a [machine-to-machine (M2M) application]({{base_path}}/guides/applications/register-machine-to-machine-app). Set up the application once, then request a token with the scopes that each task needs.

!!! warning "Call the {{ cd_name }} from your backend only"
    Keep the access token of the M2M application on your server. Do not send it to a browser or a mobile app. Give the application only the scopes that it needs. Do not give the application that your customer-facing backend uses the scopes that manage settings, profile attributes, unification rules, or organizations.

## Set up the application

1. On the Console, go to **Applications** and select your M2M application.
2. Go to the **Authorization** tab, and authorize the Customer Data Service API resources that hold the scopes your backend needs. Authorize only those scopes. See [API resources and scopes](#api-resources-and-scopes). The [use cases]({{base_path}}/guides/customer-data/use-cases/) need the following scopes:
    - `internal_cds_profile_create`, `internal_cds_profile_update`, and `internal_cds_profile_view`, from the **Customer Data Service profile management API**.
    - `internal_cds_profile_link`, from the same API, if your backend links profiles through the link API.
3. Go to the **Protocol** tab. Under **Access Token**:
    - Set **Token type** to **JWT**.
    - Add `iam-cds` to **Audience**. The client ID of the application remains an audience by default.

    {% if product_name == "WSO2 Identity Server" %}

    ![Access Token settings with the JWT token type and the iam-cds audience]({{base_path}}/assets/img/guides/customer-data/m2m-access-token-audience.png){: width="600" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}

    {% endif %}

4. Click **Update**.

## Get an access token

Your backend calls the {{ cd_name }} APIs with an access token of its M2M application. The {{ cd_name }} accepts the token only when each of the following is true:

- The token is a JWT. The {{ cd_name }} rejects opaque access tokens from your applications. Only the {{ product_name }} Console calls the {{ cd_name }} with an opaque token.
- The audience (`aud`) of the token includes `iam-cds`.
- {{ product_name }} issued the token for the organization in the request path.

Otherwise, the {{ cd_name }} returns `401` with the `CDS-10002` error code.

The token must also carry the scope that the operation requires. A valid token without that scope gets `403` with the `CDS-10003` error code.

Exchange the client ID and client secret of the application for a token with the client credentials grant. Request the scopes that your backend needs.

{% include "../fragments/backend-token-example.md" %}

Send the token in the `Authorization: Bearer <access_token>` header of each request to the {{ cd_name }}.

To call the {{ cd_name }} for a child organization, get a token for the child organization instead. See [Get an access token for a child organization](#get-an-access-token-for-a-child-organization).

## Get an access token for a child organization

A token for a child organization has the same requirements as a token for the root organization: it must be a JWT, and its audience must include `iam-cds`. See [Get an access token](#get-an-access-token). The backend gets the token through the M2M application of the root organization, and exchanges it for a token of the child organization with the [organization switch grant]({{base_path}}/references/grant-types/#organization-switch-grant).

1. In the root organization, [set up the M2M application](#set-up-the-application) to issue JWT access tokens with the `iam-cds` audience.
2. [Share the application]({{base_path}}/guides/organization-management/share-applications/) with the child organizations. The **Organization Switch** grant type is shown only after you share the application.
3. In the **Protocol** tab of the application, add **Organization Switch** to **Allowed grant types**, and click **Update**.
4. In the **Authorization** tab, authorize the Customer Data Service API resources of organizations, whose names end with **(organization)**, for the `internal_org_cds_*` scopes that your backend needs. For example, authorize the **Customer Data Service profile management API (organization)** for `internal_org_cds_profile_view`.
5. Get a token of the root organization with the client credentials grant. Request the `internal_org_cds_*` scopes that your backend needs.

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
            -d 'scope=internal_org_cds_profile_view internal_org_cds_profile_create'
            ```

        === "Sample response"

            ```json
            {
              "access_token": "<JWT access token of the root organization>",
              "scope": "internal_org_cds_profile_create internal_org_cds_profile_view",
              "token_type": "Bearer",
              "expires_in": 3600
            }
            ```

6. Exchange the token for a token of the child organization. Send the ID of the child organization in `switching_organization`, and the same scopes.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic <base64(client_id:client_secret)>' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=organization_switch' \
            -d 'token=<access_token_of_the_root_organization>' \
            -d 'switching_organization=<organization_id>' \
            -d 'scope=<space_separated_scopes>'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.sdkconfig.baseUrl}}/oauth2/token' \
            -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
            -H 'Content-Type: application/x-www-form-urlencoded' \
            -d 'grant_type=organization_switch' \
            -d 'token=<access_token_of_the_root_organization>' \
            -d 'switching_organization=80cacd0e-69b0-42ea-8910-86d480d4caa9' \
            -d 'scope=internal_org_cds_profile_view internal_org_cds_profile_create'
            ```

        === "Sample response"

            ```json
            {
              "access_token": "<JWT access token of the child organization>",
              "scope": "internal_org_cds_profile_create internal_org_cds_profile_view",
              "token_type": "Bearer",
              "expires_in": 3600
            }
            ```

    The new token is a JWT with the `iam-cds` audience, and its `org_id` claim holds the ID of the child organization.

7. Call the {{ cd_name }} under the path of the child organization with the new token.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/o/<organization_id>/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token_of_the_child_organization>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/o/80cacd0e-69b0-42ea-8910-86d480d4caa9/cds/api/v1/profiles/26e8de7a-7766-47af-a21c-6e15f03316ee' \
            -H 'Authorization: Bearer <access_token_of_the_child_organization>'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "26e8de7a-7766-47af-a21c-6e15f03316ee",
              "meta": {
                "created_at": "2026-12-07T17:20:24.231728Z",
                "updated_at": "2026-12-07T17:20:24.231728Z",
                "location": "{{content.cds.baseUrl}}/o/80cacd0e-69b0-42ea-8910-86d480d4caa9/cds/api/v1/profiles/26e8de7a-7766-47af-a21c-6e15f03316ee"
              }
            }
            ```

A token works only under the path of the organization that {{ product_name }} issued it for. A token of the root organization gets `401` with the `CDS-10002` error code under the path of a child organization. A token of a child organization gets the same response under the path of the root organization.

## API resources and scopes

Authorize only the resources and scopes that each task needs. See [API resources and scopes]({{base_path}}/references/customer-data/api-resources-and-scopes/).

For child-organization operations, see [Scopes of child organizations]({{base_path}}/references/customer-data/api-resources-and-scopes/#scopes-of-child-organizations).

{% if product_name == "WSO2 Identity Server" %}

## Next steps

[Try the Wayfinder quickstart]({{base_path}}/guides/customer-data/get-started/unify-profiles/) to see profile unification in a sample application.

{% endif %}

## Related

- [Organizations]({{base_path}}/guides/customer-data/concepts/organizations)
- [Use cases]({{base_path}}/guides/customer-data/use-cases/)
- [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/)

{% endif %}
