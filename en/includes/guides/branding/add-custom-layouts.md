
# Customize layouts

You can customize the layout and branding of user interfaces like the login page, registration page, username and password recovery pages, and single sign-on pages.

All UIs are available in the following apps located in the `<IS_HOME>/repository/deployment/server/webapps` folder.

- `authenticationendpoint`
- `accountrecoveryendpoint`
 - `x509certificateauthenticationendpoint`

## General components of the UI

All pages of WSO2 Identity Server are separated into three general components as shown below. You can reference these components when you form the custom layout.

![Login Page]({{base_path}}/assets/img/guides/branding/login-page-labelled.png)

## Layout syntaxes

This section explains the special syntax that you can use to create a custom layout.

- **Condition block**
    
    This is similar to an `IF` block. In the following example, the condition block will activate or deactivate according to the value of the `isPolicyPage` variable.

    ```html hl_lines="1 17"
    {% raw %}
    {{#isPolicyPage}}
    <main class="policy-page">
        <div class="ui borderless top fixed app-header menu" id="app-header">
            <div class="ui container">
                <div class="header item product-logo">
                    {{{ProductHeader}}}
                </div>
            </div>
        </div>
        <div class="app-content policy-page-content" style="padding-top: 62px;">
            <div class="ui container">
                {{{MainSection}}}
            </div>
        </div>
    </main>
    {{{ProductFooter}}}
    {{/isPolicyPage}}
    {% endraw %}
    ```
    
    - If the value of `isPolicyPage` is `true` or any non-empty string, then the content inside the block will be executed.
    - For all other values including `null` and `undefined`, the content of the block will not be executed.

- **Not Condition Block**

    This is similar to an `IF` block but with a NOT condition. 

    ```html hl_lines="1 12"
    {% raw %}
    {{^isPolicyPage}}
    <div class="page-wrapper layout-file {{#isErrorResponse}}error-page{{/isErrorResponse}}
        {{#isSuccessResponse}}success-page{{/isSuccessResponse}}">
        <main class="center-segment">
            <div class="ui container medium center aligned middle">
                {{{ProductHeader}}}
                {{{MainSection}}}
            </div>
            {{{ProductFooter}}}
        </main>
    </div>
    {{/isPolicyPage}}
    {% endraw %}
    
    ```
    
    - If the value of `isPolicyPage` is `false`, an empty string, `null` or `undefined`, the content inside the block will be executed. 
    - For all other values, the content of the block will not be executed.

- **Component Syntax**

    This syntax will be used to indicate the position of the general component in the custom layout code. The component syntaxes will be replaced with actual content at runtime.
    
    ```html hl_lines="6 7 9"
    {% raw %}
    {{^isPolicyPage}}
    <div class="page-wrapper layout-file {{#isErrorResponse}}error-page{{/isErrorResponse}}
        {{#isSuccessResponse}}success-page{{/isSuccessResponse}}">
        <main class="center-segment">
            <div class="ui container medium center aligned middle">
                {{{ProductHeader}}}
                {{{MainSection}}}
            </div>
            {{{ProductFooter}}}
        </main>
    </div>
    {{/isPolicyPage}}
    {% endraw %}
    
    ```


- **Data Syntax**
    
    This syntax can be used to add data to the layout code.

    ```html
    {% raw %}
    <script src="{{BASE_URL}}/script.js"></script>
    {% endraw %}
    ```

     The value stored in the `BASE_URL` variable will be converted to a string and placed in the corresponding location at runtime. All data syntax values will be sanitized before adding to the layout code.

    !!! info
        All these variables will be provided by `JSP` pages. To get more data from JSP pages, add the data into the `layoutData` map object found in each JSP page.

## Add custom layouts

Follow the steps below to customize the layout for login, registration , username and password recovery, and single sign-on pages.

!!! tip
    While `authenticationendpoint` is used to explain the steps below, the same steps can be carried on for `accountrecoveryendpoint` and `x509certificateauthenticationendpoint`.

!!! note
    The `<IS_HOME>/repository/deployment/server/webapps/` directory will be referred to as the `webapps` folder in the following steps.
    
### Step 1: Create the extensions folder

Navigate to `webapps/authenticationendpoint` and create a new folder named `extensions`.

### Step 2: Create the basic custom layout resources

To create the basic custom layout resources:

1. In the `authenticationendpoint` folder, navigate to the created `extensions` folder and create the `layouts`, `custom` and `carbon.super` folders as follows.
    
    ```
    └── extensions
        └── layouts
            └── custom
                └── carbon.super
    ```

    {% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version != "7.0.0") %}

    !!! note "Application-specific layouts"
        To add application-specific custom layouts, create a folder called `apps` under the organization folder (carbon.super). Within the `apps` folder, create a folder for each application and name it with the UUID of the application.

        The structure will look as follows.

        ```
        └── extensions
            └── layouts
                └── custom
                    └── carbon.super
                        └── apps
                            └── <UUID_OF_APP>
        ```
    

        Follow the next steps of the guide, but apply them to the `UUID_OF_APP` folder instead of `carbon.super`.

    {% endif %}

3. Navigate to the `webapps/authenticationendpoint/includes/layouts/centered` folder, copy the `body.html` file, and add it to the created `carbon.super` folder.

4. Create the following files and the folder inside the `carbon.super` folder:
    - `styles.css` file
    - `script.js` file
    - `assets` folder

### Step 3: Add a custom layout design

To add a custom layout to the login page:

1. Navigate to `webapps/authenticationendpoint/extensions/layouts/custom/carbon.super/` and follow the instructions provided below:

    1. Copy the code snippet from the [html file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/body.html){target="_blank"} into the `body.html` file.

    2. Copy the code snippet from the [css file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/styles.css){target="_blank"}  and paste it into the `styles.css` file.

        !!! note
            If you are using the default html page provided by the product, please use the exact CSS class names when overriding the existing styles.

    3. Copy the code snippet from the [javascript file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/script.js){target="_blank"} file  into the `script.js` file.

    4. Copy the [illustration.svg file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/illustration.svg){target="_blank"} into the `assets` folder.

    !!! note
        To update the header and the footer, use the [Branding UI]({{base_path}}/guides/branding/configure-ui-branding/#update-branding).

2. Download the relevant [identity-apps source code]({{content.identity_apps_core_release_url}}){target="_blank"} from GitHub and extract it. This directory will be referred to as `IDENTITY_APPS_HOME` in the next step.

3. Setup the development tools.
    1. Install [JDK 11](https://openjdk.org/projects/jdk/)
    2. Install [Maven](https://maven.apache.org/download.cgi).

4. Follow the steps below to build the layouts.

    1. Copy the `<IS_HOME>/repository/deployment/server/webapps/authenticationendpoint/extensions/layouts/custom` directory and place it into the `<IDENTITY_APPS_HOME>/identity-apps-core/components/login-portal-layouts/layouts` directory.

    2. Navigate to `<IDENTITY_APPS_HOME>/identity-apps-core/components/login-portal-layouts` directory and build the source code using `mvn clean install` command (Build should be succeeded for further steps).

    3. Copy the `<IDENTITY_APPS_HOME>/identity-apps-core/apps/authentication-portal/src/main/webapp/extensions/layouts/custom` folder (Compiled version of the layout source code) and paste it into the `<IS_HOME>/repository/deployment/server/webapps/authenticationendpoint/extensions/layouts` directory. If a `custom` folder already exists in the target location, replace it with the newly copied folder.

5. To enable custom branding, go to **Branding** > **Styles & Text** > **Design** in the WSO2 Identity Server Console.
Select **Custom** layout as the **Login Layout** and click **Save & Publish** to apply the branding configurations.

    !!! tip
        If the server stops working after the changes are added, restart the server before verifying the changes.

6. Refresh the browser and check out the added custom layout.

{% if product_name == "WSO2 Identity Server" and is_version == "7.1.0" %}

## Add custom layouts for organizations

If you have set up [organizations]({{base_path}}/guides/organization-management/manage-organizations/), you can add a custom layout for an organization. The steps above place the layout in the `carbon.super` folder, which serves the root organization. An organization uses a folder of its own, named with the organization ID.

{% if product_name == "WSO2 Identity Server" and is_version == "7.1.0" %}
!!! note "Required updates"
    Custom layouts for organizations require update level 66 or later. To have the login page fall back to the default layout when an organization has no layout folder of its own (see [Step 3](#step-3-publish-the-custom-layout-for-the-organization)), you need update level 83 or later.
{% endif %}

!!! tip
    The steps below use `authenticationendpoint` as the example. To apply the custom layout to all pages, repeat Steps 1 and 2 for `accountrecoveryendpoint` and `x509certificateauthenticationendpoint`. You need to build only once.

### Step 1: Create the layout folder for the organization

1. In the `webapps/authenticationendpoint/extensions/layouts/custom` folder, create a folder named with the organization ID.

2. To add a layout for a specific application of the organization, create an `apps` folder inside it, and a folder named with the application ID inside `apps`.

    ```
    └── extensions
        └── layouts
            └── custom
                ├── carbon.super
                └── <ORGANIZATION_ID>
                    └── apps
                        └── <APPLICATION_ID>
    ```

    {% if product_name == "WSO2 Identity Server" and is_version == "7.1.0" %}
    !!! note "Application-level layouts inherited from a parent organization"
        From update level 83, an application in an organization can use the custom layout of an ancestor organization's application-level branding that it inherits. This is turned off by default. To turn it on, add the following to the `<IS_HOME>/repository/conf/deployment.toml` file.

        ```toml
        [webappscommon]
        inherit_app_level_custom_layout = true
        ```

        When it is turned off, the layout is read from the requesting organization and application. Organization-level layouts are not affected.
    {% endif %}

3. Create the following files and the folder inside the `<ORGANIZATION_ID>` folder (or the `<APPLICATION_ID>` folder for an application-specific layout):
    - `body.html` file
    - `styles.css` file
    - `script.js` file
    - `assets` folder

    !!! note
        You do not create the `body.ser` file manually. The build in [Step 2](#step-2-add-the-layout-design-for-the-organization) generates it.

### Step 2: Add the layout design for the organization

1. Add the layout code to the folder you created.

    1. Copy the code snippet from the [html file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/body.html){target="_blank"} into the `body.html` file.

    2. Copy the code snippet from the [css file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/styles.css){target="_blank"} into the `styles.css` file.

    3. Copy the code snippet from the [javascript file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/script.js){target="_blank"} into the `script.js` file.

    4. Copy the [illustration.svg file](https://github.com/wso2/docs-is/tree/master/en/identity-server/{{is_version}}/docs/assets/code-samples/illustration.svg){target="_blank"} into the `assets` folder.

    5. In the `body.html` file, replace `carbon.super` with the organization ID in the illustration image path and the script path. For an application-specific layout, use `<ORGANIZATION_ID>/apps/<APPLICATION_ID>` instead.

        ```html
        <img src="extensions/layouts/custom/<ORGANIZATION_ID>/assets/illustration.svg" alt="Auth Page Illustration Image">
        ...
        <script src="extensions/layouts/custom/<ORGANIZATION_ID>/script.js"></script>
        ```

2. Download the relevant [identity-apps source code]({{content.identity_apps_core_release_url}}){target="_blank"} from GitHub and extract it. This directory will be referred to as `IDENTITY_APPS_HOME` in the next steps.

3. Setup the development tools.
    1. Install [JDK 11](https://openjdk.org/projects/jdk/)
    2. Install [Maven](https://maven.apache.org/download.cgi).

4. Follow the steps below to build the layouts.

    1. Copy the `<IS_HOME>/repository/deployment/server/webapps/authenticationendpoint/extensions/layouts/custom` directory, which contains the `<ORGANIZATION_ID>` folder, and place it into the `<IDENTITY_APPS_HOME>/identity-apps-core/components/login-portal-layouts/layouts` directory.

    2. Navigate to the `<IDENTITY_APPS_HOME>/identity-apps-core/components/login-portal-layouts` directory and build the source code using the `mvn clean install` command. The build must succeed before you continue.

    3. Copy the compiled `<ORGANIZATION_ID>` folder from the `<IDENTITY_APPS_HOME>/identity-apps-core/apps/authentication-portal/src/main/webapp/extensions/layouts/custom` directory and paste it into the `<IS_HOME>/repository/deployment/server/webapps/authenticationendpoint/extensions/layouts/custom` directory. Replace the existing `<ORGANIZATION_ID>` folder. The compiled folder contains the generated `body.ser` file.

    !!! tip
        The same build generates the compiled layout for all the apps. To apply the layout to the other apps, copy the compiled `<ORGANIZATION_ID>` folder in the same way:

        - **accountrecoveryendpoint:** from `<IDENTITY_APPS_HOME>/identity-apps-core/apps/recovery-portal/src/main/webapp/extensions/layouts/custom`
        - **x509certificateauthenticationendpoint:** from `<IDENTITY_APPS_HOME>/identity-apps-core/apps/x509-certificate-authentication-portal/src/main/webapp/extensions/layouts/custom`

### Step 3: Publish the custom layout for the organization

The organization uses its custom layout only after it publishes its own branding.

1. Switch to the organization in the {{product_name}} Console.
2. Go to **Branding** > **Styles & Text** > **Design**.
3. Select **Custom** as the **Login Layout** and click **Save & Publish**.

!!! note
    Until the organization publishes its own branding, it inherits the branding of its parent, and the layout files are read from the parent's folder. The organization's own folder is ignored. Branding is inherited as a whole. See [UI branding inheritance]({{base_path}}/guides/organization-management/inheritance-in-organizations/ui-branding-inheritance/) for details.

### Step 4: Verify the custom layout

1. Open the sign-in page of the organization and refresh the browser. The custom layout should appear.
2. To check which organization the layout is read from, call the branding preference resolve API.

    ```bash
    curl -k 'https://localhost:9443/o/<organization-id>/api/server/v1/branding-preference/resolve?type=ORG&name=<organization-id>&locale=en-US'
    ```

    In the response, read `resolvedFrom.organization`. This field is available from update level 83. On earlier update levels, read `resolvedFrom.name` instead.

    - If it is the ID of the parent organization (or `carbon.super`), the organization inherits, and the layout files are read from that organization's folder.
    - If it is the organization's own ID, the layout files are read from its own folder.

    The Console shows **Custom** as selected even in an organization that only inherits it, so use this check instead of the Console.

### Prevent the default layout from appearing

If an organization only inherits its branding, the **Design** tab shows **Custom** as selected. If an administrator saves any field in that organization, such as the display name, logo or colors, the organization stores `activeLayout: custom` for itself and starts resolving branding from its own level.

If the organization has no folder of its own, the login page then shows the default layout instead of the parent's custom layout{% if product_name == "WSO2 Identity Server" and is_version == "7.1.0" %}, and nothing is logged (update level 83 and later){% else %}, and nothing is logged{% endif %}. To avoid this, add the layout files to the organization's folder before saving any branding change.

### Revert to the parent's layout

To make an organization use its parent's layout again, switch to that organization, go to **Branding** > **Styles & Text** > **Danger Zone** and click **Revert to default**.

- Application-specific branding has its own revert. Revert it separately for each application.
- Reverting removes all branding saved at that level, including any custom text. For more information, see [Configure UI branding]({{base_path}}/guides/branding/configure-ui-branding/#revert-branding).

{% endif %}


## Best Practices

Use the following best practices when creating a custom layout:

- Add a prefix for the new CSS classes so that the newly added classes will not conflict with existing classes.

- The `<layout:main>` tag accepts an optional `compile` parameter, which defaults to `false`. During local development, you can set `compile="true"` on the pages you are testing to have the layout compile from `body.html` at runtime, so changes are picked up without manually recompiling. Remove this flag before deploying to production.

    !!! note
        Even with `compile="true"`, the login flow resolver still checks for a `body.ser` file in the custom layout directory and falls back to the default layout if it is missing. When developing locally, add an empty placeholder `body.ser` file alongside the `body.html` file so that the resolver proceeds with the custom layout and compiles the `body.html` at runtime.