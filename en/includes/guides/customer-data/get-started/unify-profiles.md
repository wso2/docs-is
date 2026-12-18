{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set release = "0.2.0" %}
{% if product_name == "WSO2 Identity Server" %}
{% set idp = "Identity Server" %}
{% set placeholders = "Replace `<CDD_HOME>` with the CDD installation path. If your servers don't run on the default localhost URLs, change them." %}
{% else %}
{% set idp = product_name %}
{% set placeholders = "Replace `<your-organization-name>` with the name of your organization." %}
{% endif %}

# Unify anonymous and registered profiles

Save a trip as a guest in Wayfinder, a sample travel application. Then sign in and verify that Customer Data Directory (CDD) carries the saved trip over to your account.

## Before you begin

{% if product_name == "WSO2 Identity Server" -%}

- Use an isolated local test environment with fictional data. Run {{ product_name }} 7.3.0 at update level 7.3.0.27 or later. [Install and connect CDD](https://github.com/wso2/identity-customer-data-service/blob/wayfinder-sample-v{{ release }}/docs/guides/on-prem-installation.md), then [enable CDD]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/) for the root organization.
{%- else -%}
- Use a test organization with fictional data. [Enable CDD]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/) for it.
{%- endif %}
- [Register a machine-to-machine application]({{base_path}}/guides/applications/register-machine-to-machine-app/) for setup, such as **Wayfinder setup**. On its **Authorization** tab, authorize these API resources:
    - **Application Management API**, with all scopes.
    - **API Resource Management API**, with **View API Resource**.
    - **Identity Governance Management API**, with **View Identity Governance**.
- After you enable CDD, [create a test user and set a password for them]({{base_path}}/guides/users/onboard-users/#onboard-single-user). {{ idp }} synchronizes the new user to CDD, which creates a permanent profile. Use the test account to sign in to Wayfinder.
- Install Node.js 22.12 or later with npm. Run the commands in Bash.

## Download, set up, and run Wayfinder

1. On the Wayfinder release page, select `sample-app-wayfinder-{{ release }}.zip` under **Assets**. Extract the ZIP and install the dependencies from the extracted directory. [Wayfinder release](https://github.com/wso2/identity-customer-data-service/releases/tag/wayfinder-sample-v{{ release }}) · [View source](https://github.com/wso2/identity-customer-data-service/tree/wayfinder-sample-v{{ release }}/samples/apps/wayfinder-sample)

    ```bash
    npm ci
    ```

2. Run setup with the setup application. {{ placeholders }} Keep `backend/.env` private because it contains the application credentials.

    !!! note "If port 3000 is in use"

        Export `APP_BASE_URL` before your first setup with an available localhost HTTP URL such as `http://localhost:3015`.

    ```bash
    {% if product_name == "WSO2 Identity Server" %}export NODE_EXTRA_CA_CERTS="<CDD_HOME>/repository/resources/security/server.crt"
    {% endif %}export IS_BASE_URL='{{ content.sdkconfig.baseUrl }}'
    export CDD_BASE_URL='{{ content.cds.baseUrl }}/cds/api/v1'
    read -r -p 'Client ID of the setup application: ' IS_ADMIN_CLIENT_ID
    read -r -s -p 'Client secret of the setup application: ' IS_ADMIN_CLIENT_SECRET
    printf '\n'
    export IS_ADMIN_CLIENT_ID IS_ADMIN_CLIENT_SECRET
    npm run setup
    unset IS_ADMIN_CLIENT_SECRET
    ```

{% if product_name == "WSO2 Identity Server" %}
    `NODE_EXTRA_CA_CERTS` makes Node.js trust the bundled localhost certificate that both services use. If they use different certificates, point it to a PEM bundle that contains both. Your browser must also trust the Identity Server certificate.

{% endif %}
    Setup creates or reuses two applications in {{ idp }}. **Wayfinder sample - web** signs users in with OpenID Connect. **Wayfinder sample - CDD access** gives the Wayfinder backend scoped access to manage profiles and record consent.

    In CDD, setup defines the travel attributes and the **Travel personalization** consent category. The category covers **Viewed destinations**, **Saved destinations**, **Explored destinations**, and **Preferred cabin**. Setup also provisions a separate **Newsletter** category and its **Newsletter email** attribute for another feature in the sample.

    If setup reports that self-registration is off, continue with the test user you created. Check warnings about missing scopes, redirect URLs, or conflicting attribute definitions before starting the app.

    ??? note "Inspect the setup"

        Setup uses a temporary application to provision the CDD schema and consent categories, then removes it. The two Wayfinder applications remain available for the walkthrough.

        - In **Applications**, open **Wayfinder sample - web** to see its OpenID Connect settings. Under **Wayfinder sample - CDD access** > **Authorization**, you can see the scopes the backend uses to create, read, update, and link profiles and work with consent. [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/)
        - In **Customer Data** > **Profile Attributes**, look for the sample attributes. The three destination attributes use **Combine** and allow multiple values. **Preferred cabin** and **Newsletter email** use **Overwrite** and hold one value each. [Merge strategies]({{base_path}}/guides/customer-data/concepts/profile-attributes/#merge-strategies)
        - Use the CDD API to see which attributes each consent category covers. [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/)

3. When setup reports `Done`, start Wayfinder in the same terminal.

    ```bash
    npm run dev
    ```

    Open the URL printed after `Wayfinder is running at` in a private browser window. Use that same window through sign-in.

## Save a trip as a guest

1. Select **Yes, remember**. Wayfinder creates a temporary profile and records your travel personalization consent. CDD uses that consent to determine which travel attributes Wayfinder can read.

    ![Wayfinder home page with the Remember your trips and preferences prompt and the Yes, remember button]({{base_path}}/assets/img/guides/customer-data/wayfinder-sample-consent-prompt.png){: width="auto" style="display: block; margin: 0;"}

2. On the **Lisbon** card, select **View destination**, then select the heart labeled **Save Lisbon to your trips**.
3. Open **Developer view** using the code icon in the header. On the **Profile** tab, check that **User** shows **none (guest)** and note the temporary ID shown under **Profile**.

    <figure>
      <div style="aspect-ratio: 2 / 1; overflow: hidden;">
        <img src="{{base_path}}/assets/img/guides/customer-data/wayfinder-sample-guest-profile.png" alt="Lisbon saved as a guest alongside the Developer view Profile tab showing a temporary profile ID, User none (guest), and lisbon in saved destinations." style="display: block; width: 100%;">
      </div>
    </figure>

## Sign in and verify the unified profile

1. Select **Sign in** and enter the test user's credentials.

    The Wayfinder backend calls `POST /profiles/link` with the temporary profile ID and the authenticated user's ID. When a permanent profile already exists, CDD matches the two profiles by user ID and merges them in the background. This uses built-in matching and requires no custom unification rule. The **Combine** strategy preserves saved destinations from both profiles. Wayfinder records your consent on the account profile so it can read your saved trips. [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user)

2. When Wayfinder says your saved trip is on your account, open **Your trips** and check that Lisbon shows **Saved as guest**.
3. In **Developer view** > **Profile**, check that **User** shows a user ID and that `traits.saved_destinations` contains `lisbon`. Compare the profile IDs.

    - **CDD merged the profiles.** The temporary ID appears under **Linked profiles**, marked **this browser**.
    - **CDD kept the temporary profile as the account profile.** The same ID appears under **Profile**. Wayfinder says the guest profile became the account profile.

<figure>
  <div style="aspect-ratio: 2 / 1; overflow: hidden;">
    <img src="{{base_path}}/assets/img/guides/customer-data/wayfinder-sample-unified-profile.png" alt="Lisbon marked Saved as guest alongside the Developer view Profile tab showing a user ID, a linked profile marked this browser, and lisbon in saved destinations." style="display: block; width: 100%;">
  </div>
  <figcaption>Wayfinder after a merge into an existing account profile.</figcaption>
</figure>

If **Bringing your trips over…** persists, reload the page in the same window.{% if product_name == "WSO2 Identity Server" %} If it stays pending, check [user synchronization]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).{% endif %}

To check the merge in the Console, open **Customer Data**, find the account profile by its ID, and select **Unified Profiles**. [View a profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#view-a-profile)

![The Unified Profiles tab of the account profile listing the temporary profile ID and the system:user_id_match rule]({{base_path}}/assets/img/guides/customer-data/wayfinder-sample-console-unified-profiles.png){: width="auto" style="display: block; margin: 0;"}

## Clean up

1. Stop Wayfinder. In the extracted directory, export the URLs and the credentials of the setup application as you did for setup, run `npm run cleanup`, and unset `IS_ADMIN_CLIENT_SECRET`. The script removes the applications it created and lists any sample profile attributes and consent categories it created. It doesn't remove the setup application. Delete it from **Applications** when you no longer need it.
2. Delete the test user from **User Management** > **Users**. CDD removes the user's permanent profile and any profiles merged into it. If you stopped before linking, [delete the temporary profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#delete-a-profile) using the ID you recorded.
3. If you no longer need the sample configuration, remove the listed attributes from **Customer Data** > **Profile Attributes** and delete the listed consent categories through the CDD API. [Delete a consent category]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories/#delete-a-consent-category)

## Next steps

Learn how to link guest profiles from your application using the link API or the profile cookie. [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles/)

{% endif %}
