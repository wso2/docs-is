{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

<span id="configure-customer-data-directory-settings"></span>

# Configure application access and profile retention

Configure which browser origins can call the {{ cd_name }} (CDD), which applications read full profiles, and how long temporary profiles are kept. These settings are on the **Settings** page of **Customer Data** in the Console. The **Profile unification** section of the same page is described in [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence).

A child organization uses the allowed origins and the temporary profile retention of its root organization. It can't change these settings. See [Organizations]({{base_path}}/guides/customer-data/concepts/organizations).

To open the settings, go to **Customer Data** on the Console, and select **Settings** at the top of the page. Select **Update** to save your changes.

## Allow browser origins

Under **Allowed origins**, add the browser origins of your organization's apps that call CDD, such as a web app that uses the SDK. These origins apply only to requests for your organization, and add to the origins allowed for every organization, such as the Console. Your child organizations use the same origins.

Enter each origin as `scheme://host[:port]`, without a path, a trailing slash, or a wildcard.

## Give applications full profile access

Under **Applications with full profile access**, add the applications allowed to access all the customer data on a profile. The list shows **Console** by default.

An application in this list isn't filtered by consent. It reads every attribute of a profile, and the application data of every application. Give full access only to applications that need it. See [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile).

## Set temporary profile retention

Under **Temporary profile retention**, set:

- **Retention period**: the number of days without an update before a temporary profile is deleted. The default is 90 days.
- **Cleanup interval**: the number of days between two cleanups. The default is 30 days.

The cleanup never deletes profiles that belong to a user or that are merged with another profile. Deletion is permanent. See [Temporary profile retention]({{base_path}}/guides/customer-data/concepts/profiles/#temporary-profile-retention).

## Configure the settings with the API

<!-- vale WSO2-IAM.NoInformalAbbreviations = NO -->
To use the API, [get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service config management API**. Changing these settings needs the `internal_cds_admin_config_update` scope.
<!-- vale WSO2-IAM.NoInformalAbbreviations = YES -->

The settings are the `cors_allowed_origins`, `system_applications`, `temporary_profile_retention_days`, and `temporary_profile_cleanup_interval_days` fields of `/config`. Each retention setting is a whole number of days, at least 1.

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

Only the fields in the body change. `system_applications` replaces the whole list, so include every application that keeps full profile access, such as the Console.

## Related

- [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence)
- [Consent]({{base_path}}/guides/customer-data/concepts/consent)
- [Profiles]({{base_path}}/guides/customer-data/concepts/profiles)

{% endif %}
