{% if product_name == "WSO2 Identity Server" and is_version > "7.2.0" %}
{% set cd_name = "Customer Data Directory" %}

# Quickstart: Unify anonymous and registered profiles

Capture a visitor's browsing preferences, create their account, and bring both together in one {{ cd_name }} (CDD) profile. You will verify the combined data through the API and can inspect it in the Console.

A fictional patient portal records Laura Wilson's service interests and preferred clinic before she has an account. After she registers, the portal keeps those preferences with her account details. This guide uses fictional browsing preferences and simulates registration with the SCIM 2.0 API. No sample application is required.

You run the commands from a terminal acting as the portal backend. Linking by user ID requires no unification rule. For browser integration, see [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles/).

## Before you begin

- Have a running {{ product_name }} instance and a connected CDD deployment. Deploying and connecting the services is a prerequisite to this quickstart.
- Use a root organization where you can manage applications, authorize APIs, create users, and configure customer data. [Enable CDD]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/) before you continue.
- Install Bash, [jq](https://jqlang.org/download/), and `curl` with support for `--fail-with-body`.
- Get a PEM certificate bundle that trusts both service endpoints. For an unchanged local CDD distribution and the default Identity Server certificate, you can use `<CDD_HOME>/repository/resources/security/server.crt`. For other deployments, get the appropriate CA bundle from your administrator.

Run the blocks in order in one new Bash session.

## 1. Set up API access

1. In the Console, go to **Applications** > **New Application**, select **M2M Application**, and register an application named `CDD quickstart`. Use a unique application name if that name already exists.
2. On its **API Authorization** tab, authorize these scopes:

    | API resource | Scopes |
    | --- | --- |
    | **Customer Data Service profile schema attribute management API** | `internal_cds_profile_schema_create`, `internal_cds_profile_schema_delete` |
    | **Customer Data Service consent category management API** | `internal_cds_consent_category_create`, `internal_cds_consent_category_delete` |
    | **Customer Data Service profile management API** | `internal_cds_profile_create`, `internal_cds_profile_update`, `internal_cds_profile_view`, `internal_cds_profile_link`, `internal_cds_profile_consent_update` |
    | **SCIM2 Users API** | `internal_user_mgt_create`, `internal_user_mgt_delete` |

    The delete scopes are used during cleanup.

3. On the **Protocol** tab, set the access token type to **JWT**, add `iam-cds` to **Audience**, and select **Update**. Keep the application's client ID in the audience list.
4. Copy the **Client ID** and **Client Secret** from this tab. See [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/) for the complete configuration instructions.

Set the organization-specific base URLs. The defaults below are for a local installation. `IS_BASE_URL` serves authentication and user management; `CDD_BASE_URL` serves the CDD API and includes the organization path. Both must identify the same organization.

!!! warning "A failed check ends this Bash session"
    A failed request, check, or wait timeout ends this session and loses captured variables. Keep the printed IDs for cleanup. If the session ends, use the [Console cleanup instructions](#clean-up).

```bash
set -euo pipefail
IS_BASE_URL='{{content.sdkconfig.baseUrl}}'
CDD_BASE_URL='{{content.cds.baseUrl}}'

read -r -p 'M2M client ID: ' CLIENT_ID
read -r -s -p 'M2M client secret: ' CLIENT_SECRET
printf '\n'
read -r -p 'Path to the trusted PEM certificate bundle: ' CA_BUNDLE
test -r "$CA_BUNDLE"

RUN_ID="$(date +%s)_${RANDOM}"
INTERESTS_ATTRIBUTE="qsg_service_interests_${RUN_ID}"
CLINIC_ATTRIBUTE="qsg_preferred_clinic_${RUN_ID}"
DEMO_USERNAME="qsg.laura.${RUN_ID}"
```

The suffix keeps the tutorial's resources separate from existing data.

Request a token and capture it for later calls:

```bash
SCOPES='internal_cds_profile_schema_create internal_cds_profile_schema_delete internal_cds_consent_category_create internal_cds_consent_category_delete internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view internal_cds_profile_link internal_cds_profile_consent_update internal_user_mgt_create internal_user_mgt_delete'

TOKEN_RESPONSE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  --user "$CLIENT_ID:$CLIENT_SECRET" \
  --data-urlencode 'grant_type=client_credentials' \
  --data-urlencode "scope=$SCOPES" \
  "$IS_BASE_URL/oauth2/token")
ACCESS_TOKEN=$(jq -er '.access_token' <<< "$TOKEN_RESPONSE")

jq -e --arg requested "$SCOPES" \
  '((($requested | split(" ")) - (.scope | split(" "))) | length) == 0' \
  <<< "$TOKEN_RESPONSE" > /dev/null
unset CLIENT_SECRET TOKEN_RESPONSE
printf 'Access token issued; all required scopes granted.\n'
```

The check succeeds only if the response grants every requested scope. If it fails, authorize the missing scopes and request another token.

## 2. Define profile data and consent

Create two trait attributes. **Service Interests** allows a list of values and uses **Combine**. **Preferred Clinic** holds one value and uses **Overwrite**.

```bash
ATTRIBUTES_RESPONSE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X POST "$CDD_BASE_URL/cds/api/v1/profile-schema/traits" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg interests "$INTERESTS_ATTRIBUTE" --arg clinic "$CLINIC_ATTRIBUTE" '[
    {attribute_name: ("traits." + $interests), display_name: "Service Interests",
     value_type: "string", multi_valued: true, merge_strategy: "combine"},
    {attribute_name: ("traits." + $clinic), display_name: "Preferred Clinic",
     value_type: "string", merge_strategy: "overwrite"}
  ]')")
INTERESTS_ATTRIBUTE_ID=$(jq -er --arg name "traits.$INTERESTS_ATTRIBUTE" \
  '.[] | select(.attribute_name == $name) | .attribute_id' <<< "$ATTRIBUTES_RESPONSE")
CLINIC_ATTRIBUTE_ID=$(jq -er --arg name "traits.$CLINIC_ATTRIBUTE" \
  '.[] | select(.attribute_name == $name) | .attribute_id' <<< "$ATTRIBUTES_RESPONSE")
jq '.[] | {attribute_id, attribute_name, merge_strategy}' <<< "$ATTRIBUTES_RESPONSE"
```

A successful request returns `201` and an array of two attributes. The command prints their IDs, names, and merge strategies as two separate objects. Their IDs are also captured for cleanup. To inspect them in the Console, go to **Customer Data** > **Profile Attributes**.

![The Type and Configuration step of a profile attribute, with Combine as the merge strategy]({{base_path}}/assets/img/guides/customer-data/unify-qsg-attribute-merge-strategy.png){: width="auto" style="display: block; margin: 0;"}

Create a consent category covering both attributes:

```bash
CATEGORY_RESPONSE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X POST "$CDD_BASE_URL/cds/api/v1/consent-categories" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg run "$RUN_ID" --arg interests "$INTERESTS_ATTRIBUTE" \
    --arg clinic "$CLINIC_ATTRIBUTE" '{
      category_name: ("QSG personalized services " + $run), purpose: "personalization",
      attributes: [
        {attribute_name: ("traits." + $interests)},
        {attribute_name: ("traits." + $clinic)}
      ]
    }')")
CATEGORY_ID=$(jq -er '.category_identifier' <<< "$CATEGORY_RESPONSE")
jq '{category_identifier, category_name}' <<< "$CATEGORY_RESPONSE"
```

A successful request returns `201`. The command prints the category's identifier and name, and captures `category_identifier` as `CATEGORY_ID`. For the complete options, see [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes/) and [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/).

## 3. Capture anonymous activity

Create a temporary profile for Laura before she has an account:

```bash
TEMP_PROFILE_RESPONSE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X POST "$CDD_BASE_URL/cds/api/v1/profiles" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' --data '{}')
TEMP_PROFILE_ID=$(jq -er '.profile_id' <<< "$TEMP_PROFILE_RESPONSE")
jq -e 'has("user_id") | not' <<< "$TEMP_PROFILE_RESPONSE" > /dev/null
jq '{profile_id}' <<< "$TEMP_PROFILE_RESPONSE"
```

A successful request returns `201` with a `profile_id` and an `anonymous_profile_tracker`. The command prints only `profile_id`. The check confirms there is no `user_id`. A real backend keeps the profile ID in the visitor's server-side session.

Laura agrees to personalized services. Record that choice on her temporary profile:

```bash
curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X PUT "$CDD_BASE_URL/cds/api/v1/profiles/$TEMP_PROFILE_ID/consents" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg category "$CATEGORY_ID" \
    '[{category_identifier: $category, is_consented: true}]')"
```

A successful request returns `200`. The command prints the consent records. This `PUT` replaces the profile's consent records, so include every decision you want to keep when updating an existing profile.

Record her interest in two services and her preferred clinic:

```bash
TEMP_ACTIVITY=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X PATCH "$CDD_BASE_URL/cds/api/v1/profiles/$TEMP_PROFILE_ID?consentCategoryId=$CATEGORY_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg interests "$INTERESTS_ATTRIBUTE" --arg clinic "$CLINIC_ATTRIBUTE" '{
    traits: {($interests): ["Wellness checkups", "Nutrition counseling"],
             ($clinic): "Austin - North Lamar Clinic"}
  }')")
jq '{profile_id, traits}' <<< "$TEMP_ACTIVITY"
```

A successful request returns `200`. The command prints the profile ID and both traits. The request includes `consentCategoryId` so an application subject to consent filtering can read these attributes.

In the Console, search for `TEMP_PROFILE_ID` under **Customer Data** > **Profiles**. The **Profile Type** is **Temporary**. Open the profile and select **View** under **Profile Data**.

![A temporary profile in the profile list]({{base_path}}/assets/img/guides/customer-data/unify-qsg-temporary-profile.png){: width="auto" style="display: block; margin: 0;"}

![The traits of a temporary profile]({{base_path}}/assets/img/guides/customer-data/unify-qsg-temporary-profile-data.png){: width="auto" style="display: block; margin: 0;"}

## 4. Create the account and prepare its profile

Use SCIM to simulate Laura creating an account. Enter a password that meets your organization's password policy.

```bash
read -r -s -p 'Password for the tutorial user: ' DEMO_PASSWORD
printf '\n'
USER_RESPONSE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X POST "$IS_BASE_URL/scim2/Users" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/scim+json' \
  --data "$(jq -n --arg username "$DEMO_USERNAME" --arg password "$DEMO_PASSWORD" '{
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
    userName: $username, password: $password,
    name: {givenName: "Laura", familyName: "Wilson"},
    emails: [{value: ($username + "@example.com"), primary: true}]
  }')")
USER_ID=$(jq -er '.id' <<< "$USER_RESPONSE")
unset DEMO_PASSWORD
jq '{id, userName}' <<< "$USER_RESPONSE"
```

A successful request returns `201`. The command prints `id` and `userName`. Use the SCIM response's `id` as `USER_ID` throughout this guide. You can also create the account under **User Management** > **Users** > **Add User**, then use its **User ID**.

![The Create User wizard with illustrative account details]({{base_path}}/assets/img/guides/customer-data/unify-qsg-add-user.png){: width="auto" style="display: block; margin: 0;"}

{{ product_name }} synchronizes the new user to CDD. Wait until exactly one permanent profile for that user is available:

```bash
PERMANENT_PROFILE_ID=''
for attempt in {1..30}; do
  PROFILES_RESPONSE=$(curl --silent --show-error --fail-with-body \
    --cacert "$CA_BUNDLE" \
    -G "$CDD_BASE_URL/cds/api/v1/profiles" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    --data-urlencode "filter=user_id eq $USER_ID")
  if PERMANENT_PROFILE_ID=$(jq -er --arg user "$USER_ID" \
    '[.profiles[] | select(.user_id == $user)] | if length == 1 then .[0].profile_id else empty end' \
    <<< "$PROFILES_RESPONSE"); then
    break
  fi
  sleep 2
done
if [ -z "$PERMANENT_PROFILE_ID" ]; then
  printf 'No unique permanent profile appeared. Check user synchronization before continuing.\n' >&2
  exit 1
fi
printf 'Permanent profile: %s\n' "$PERMANENT_PROFILE_ID"
```

If the check times out, see [Troubleshoot](#troubleshoot).

Laura now has two profiles: one with her anonymous activity and one linked to her account. Record her consent on the permanent profile too. Consent records stay with the profile on which they were recorded; they do not move when profiles merge.

```bash
curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X PUT "$CDD_BASE_URL/cds/api/v1/profiles/$PERMANENT_PROFILE_ID/consents" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg category "$CATEGORY_ID" \
    '[{category_identifier: $category, is_consented: true}]')"
```

A successful request returns `200` and the consent records. For the full behavior, see [Consent and merged profiles]({{base_path}}/guides/customer-data/concepts/consent/#consent-and-merged-profiles).

Add a third service interest and a different clinic to the permanent profile so you can check both merge strategies:

```bash
curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X PATCH "$CDD_BASE_URL/cds/api/v1/profiles/$PERMANENT_PROFILE_ID?consentCategoryId=$CATEGORY_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg interests "$INTERESTS_ATTRIBUTE" --arg clinic "$CLINIC_ATTRIBUTE" '{
    traits: {($interests): ["Telehealth visits"], ($clinic): "Austin - Downtown Clinic"}
  }')"
```

A successful request returns `200`. The command prints the profile, including Laura's account information in `identity_attributes` and the new traits. The identity attributes depend on the user attributes configured in your organization.

## 5. Link the profiles

The backend links the temporary profile to the user ID from the account it created:

```bash
curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X POST "$CDD_BASE_URL/cds/api/v1/profiles/link" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  --data "$(jq -n --arg profile "$TEMP_PROFILE_ID" --arg user "$USER_ID" \
    '{profile_id: $profile, user_id: $user}')"
```

A successful request returns `200`. The command prints the linked `profile_id` and `user_id`. CDD merges profiles sharing that user ID in the background. A successful link response does not mean the merge has finished.

## 6. Verify the unified profile

Wait until the temporary profile points to the permanent profile:

```bash
MERGE_COMPLETE=false
for attempt in {1..30}; do
  LINKED_PROFILE=$(curl --silent --show-error --fail-with-body \
    --cacert "$CA_BUNDLE" \
    "$CDD_BASE_URL/cds/api/v1/profiles/$TEMP_PROFILE_ID" \
    -H "Authorization: Bearer $ACCESS_TOKEN")
  if jq -e --arg permanent "$PERMANENT_PROFILE_ID" \
    '.merged_to.profile_id == $permanent' <<< "$LINKED_PROFILE" > /dev/null; then
    MERGE_COMPLETE=true
    break
  fi
  sleep 2
done
if [ "$MERGE_COMPLETE" != true ]; then
  printf 'The expected merge was not observed. Stop and check the profiles before continuing.\n' >&2
  exit 1
fi
```

`merged_to.profile_id` must match `PERMANENT_PROFILE_ID`. The `system:user_id_match` reason confirms the profiles merged by user ID. Use the permanent profile ID for later requests.

Read that profile through the consent category and check the result:

```bash
UNIFIED_PROFILE=$(curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -G "$CDD_BASE_URL/cds/api/v1/profiles/$PERMANENT_PROFILE_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  --data-urlencode "consentCategoryId=$CATEGORY_ID")

jq -e --arg user "$USER_ID" --arg interests "$INTERESTS_ATTRIBUTE" \
  --arg clinic "$CLINIC_ATTRIBUTE" --arg temporary "$TEMP_PROFILE_ID" '
    (.user_id == $user) and
    ((.traits[$interests] | sort) == ["Nutrition counseling", "Telehealth visits", "Wellness checkups"]) and
    (.traits[$clinic] == "Austin - North Lamar Clinic") and
    any(.merged_from[]?; .profile_id == $temporary)
  ' <<< "$UNIFIED_PROFILE"
jq '{profile_id, user_id, identity_attributes, traits, merged_from}' <<< "$UNIFIED_PROFILE"
```

The check prints `true` when all assertions pass.

| Data | Before linking | Verified result |
| --- | --- | --- |
| Account details | Permanent profile | Remain on the permanent profile |
| Service interests | Two on the temporary profile and one on the permanent profile | All three values, using **Combine** |
| Preferred clinic | North Lamar on the temporary profile and Downtown on the permanent profile | North Lamar, using **Overwrite** from the incoming temporary profile |
| Profile references | Separate profiles | `merged_to` on the temporary profile and `merged_from` on the permanent profile |

For an optional Console check, search for the permanent profile ID under **Customer Data** > **Profiles**. Its **Unified Profiles** tab lists the temporary profile. On **General**, select **View** under **Profile Data** to see the combined data.

![A temporary profile listed in the Unified Profiles tab]({{base_path}}/assets/img/guides/customer-data/unify-qsg-unified-profiles.png){: width="auto" style="display: block; margin: 0;"}

![Illustrative unified profile data]({{base_path}}/assets/img/guides/customer-data/unify-qsg-permanent-profile-data.png){: width="auto" style="display: block; margin: 0;"}

## Clean up

After a successful run, delete only the resources created by this tutorial. Deleting the user also deletes their permanent CDD profile and the profile merged into it.

```bash
curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X DELETE "$IS_BASE_URL/scim2/Users/$USER_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl --silent --show-error --fail-with-body \
  --cacert "$CA_BUNDLE" \
  -X DELETE "$CDD_BASE_URL/cds/api/v1/consent-categories/$CATEGORY_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN"

for attribute_id in "$INTERESTS_ATTRIBUTE_ID" "$CLINIC_ATTRIBUTE_ID"; do
  curl --silent --show-error --fail-with-body \
    --cacert "$CA_BUNDLE" \
    -X DELETE "$CDD_BASE_URL/cds/api/v1/profile-schema/traits/$attribute_id" \
    -H "Authorization: Bearer $ACCESS_TOKEN"
done
unset ACCESS_TOKEN USER_RESPONSE
printf 'Tutorial resources deleted. Remove the tutorial application from the Console.\n'
```

Each delete returns `204` with no body. Remove the dedicated M2M application from **Applications** after cleanup.

If you stopped before the merge completed, remove any remaining temporary profile from **Customer Data** > **Profiles**. If the Bash session ended, use the Console to delete the tutorial user, profiles, category, and attributes. Their names contain the tutorial's suffix. See [Manage profiles]({{base_path}}/guides/customer-data/profiles/manage-profiles/), [Delete a consent category]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/#delete-a-consent-category), and [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes/).

## Troubleshoot

| Symptom | What to check |
| --- | --- |
| cURL reports a certificate error | Check `CA_BUNDLE`, the endpoint hostnames, and the certificates trusted by your bundle. |
| `401` with `CDS-10002` | Use a valid JWT with `iam-cds` in its audience, issued for the organization in the CDD path. Check expiry and request a new token if needed. |
| `403` with `CDS-10003`, or the scope check fails | Authorize every required scope for the tutorial application and request a new token. |
| No permanent profile appears | Confirm the user exists, CDD was enabled before user creation, and the connection between {{ product_name }} and CDD is working. See [Data sync with Identity Server]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server). |
| The response has no expected traits | For an application subject to consent filtering, pass the correct category and record consent on the profile being read. See [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent/#how-consent-filters-a-profile). |
| Link returns `409` with `CDS-11017` | The temporary profile belongs to a different user. Check both captured IDs; use a new temporary profile for a different visitor. |
| Link returns `404` with `CDS-11019` | No user has the supplied user ID. Use the SCIM response's `id`. |
| Link returns `404` with `CDS-11001` | Check that the temporary profile exists and belongs to the same organization. |
| Merge verification times out | Inspect both profiles. If there was no permanent profile at linking, the temporary profile can become permanent instead. The quickstart expects the separate permanent profile verified in step 4. See [Profiles]({{base_path}}/guides/customer-data/concepts/profiles/). |

## Next steps

- [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles/): implement the journey in an application, including profile cookies and sign-out.
- [Link anonymous profiles to users]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/): choose browser or backend linking.
- [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/accumulate-data-across-devices/): bring together activity from different devices.
- [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/): manage consent decisions and permitted reads.
- [Best practices]({{base_path}}/guides/customer-data/best-practices/): prepare your integration for production.

{% endif %}
