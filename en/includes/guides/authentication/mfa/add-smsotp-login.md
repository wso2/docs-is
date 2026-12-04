# Add MFA with SMS OTP

SMS OTP (One-Time Password) is a security mechanism where a password is sent to the user's registered mobile number, which they must enter during the login process. This password is typically valid for a short period.

During SMS OTP authentication, the user must access their mobile device to retrieve the OTP. This method ensures that only the person who has access to the registered mobile number can log in, providing an additional layer of security.

Follow the instructions given below to configure Multi-Factor Authentication (MFA) using SMS OTP in {{ product_name }}.

## Prerequisites

- To get started, you need to [register an application with {{ product_name }}]({{base_path}}/guides/applications/). You can register your own application or use one of the [sample applications]({{base_path}}/get-started/try-samples/) provided.
- [Update the user profile of the users]({{base_path}}/guides/users/manage-users/#update-the-profile) with a mobile number to which the user will receive the OTP.{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version not in ["7.0.0", "7.1.0", "7.2.0"]) %} Alternatively, [allow mobile number enrollment during login](#allow-mobile-number-enrollment-during-login) so that users without a mobile number can add one when they sign in.{% endif %}
- [Configure the SMS provider](../../notification-channels/configure-sms-provider.md) in {{product_name}}.

!!! note "Info"
    You can use SMS OTP for multi-factor authentication only if a previous authentication step is configured with **username and password** or another factor that can validate user credentials.
  
## Set up SMS OTP

{{ product_name }} has some default settings for SMS OTP, which are sufficient for most cases. If required, you can change the default settings, as explained below.

To update the default SMS OTP settings:

1. On the {{ product_name }} Console, go to **Connections** and select **SMS OTP**.
2. Update the following parameters in the **Settings** tab:

    {% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.3.0") %}
    ![Setup SMS OTP in {{ product_name }}]({{base_path}}/assets/img/guides/mfa/smsotp/setup-sms-otp-v2.png){: width="600" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}
    {% else %}
    ![Setup SMS OTP in {{ product_name }}]({{base_path}}/assets/img/guides/mfa/smsotp/setup-sms-otp.png){: width="600" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}
    {% endif %}

    {% if product_name == "WSO2 Identity Server" and (is_version == "7.0.0" or is_version == "7.1.0") %}
    <table>
      <tr>
        <th style="width: 350px;">Field</th>
        <th>Description</th>
      </tr>
      <tr>
        <td><code>SMS OTP expiry time</code></td>
        <td>Specifies the expiry time of the OTP. The generated OTP will not be valid after this expiry time.</td>
      </tr>
      <tr>
        <td><code>Use only numeric characters for OTP</code></td>
        <td>
            Specifies whether to use only numeric characters in the OTP. If this is selected, the generated OTP contains only digits (0-9).
            If this option is not selected, the OTP will contain alphanumeric characters.
        </td>
      </tr>
      <tr>
        <td><code>SMS OTP length</code></td>
        <td>Specifies the number of characters allowed in the OTP.</td>
      </tr>
    </table>
    {% else %}
    <table>
      <tr>
        <th style="width: 350px;">Field</th>
        <th>Description</th>
      </tr>
      <tr>
        <td><code>SMS OTP expiry time</code></td>
        <td>Specifies the expiry time of the OTP. The generated OTP will not be valid after this expiry time.</td>
      </tr>
      <tr>
        <td><code>Use only numeric characters for OTP</code></td>
        <td>
            Specifies whether to use only numeric characters in the OTP. If this is selected, the generated OTP contains only digits (0-9).
            If this option is not selected, the OTP will contain alphanumeric characters.
        </td>
      </tr>
      <tr>
        <td><code>SMS OTP length</code></td>
        <td>Specifies the number of characters allowed in the OTP.</td>
      </tr>
      <tr>
        <td><code>Allowed OTP resend attempt count</code></td>
        <td>Specifies the number of allowed OTP resend attempts.</td>
      </tr>
      <tr>
        <td><code>Resend OTP block time</code></td>
        <td>Specifies the time duration to block OTP resend requests after reaching the maximum allowed resend attempts.</td>
      </tr>
      {% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.3.0") %}
      <tr>
        <td><code>Notify users on OTP delivery failure</code></td>
        <td>
            If enabled, users are notified when the SMS OTP fails to send due to a connectivity or provider error. If disabled, the failure occurs silently and users are still prompted to enter the OTP without any error indication. Note that actual delivery failures (e.g., the SMS not reaching the recipient's device) may not be captured, depending on the provider used.
            This is disabled by default.
        </td>
      </tr>
      {% endif %}
      {% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version not in ["7.0.0", "7.1.0", "7.2.0"]) %}
      <tr>
        <td><code>Allow mobile number enrollment during login</code></td>
        <td>
            If enabled, users who don't have a mobile number can add and verify one during login. Learn more in <a href="#allow-mobile-number-enrollment-during-login">Allow mobile number enrollment during login</a>.
            This is disabled by default.
        </td>
      </tr>
      {% endif %}
    </table>
    {% endif %}

3. Once you update the SMS OTP settings, click **Update**.

## Enable SMS OTP for an app

{% include "../../../guides/fragments/add-login/mfa/add-smsotp-login.md" %}

{% if product_name == "WSO2 Identity Server" and is_version >= "7.3.0" %}

## Let users add a mobile number during login

By default, SMS OTP fails for users who don't have a mobile number in their profile. You can turn on progressive enrollment so that these users can add and verify a mobile number during login. This applies only when the user has already signed in with another authenticator in the same login flow.

To turn on progressive enrollment for all applications in your organization:

1. On the {{ product_name }} Console, go to **Connections** and select **SMS OTP**.
2. In the **Settings** tab, select **Allow mobile number enrollment during login**.
3. Click **Update**.

When a user without a mobile number reaches the SMS OTP step, {{ product_name }} asks them to enter a mobile number, sends an OTP to it, and saves the number to their profile once they verify the OTP.

{% if is_version == "7.3.0" %}
!!! tip "Require MFA before enrollment"
    By default, a user can add a mobile number after passing only a password. To require a factor the user already has, such as Email OTP, before they add one, see [Require MFA before SMS OTP and TOTP enrollment]({{base_path}}/guides/authentication/conditional-auth/require-mfa-before-enrollment/).
{% endif %}

{% endif %}

## How it works

When SMS OTP is enabled in the login flow of your application, the application user will be prompted with the SMS OTP authentication step once the first authentication step is completed. Given below are the high-level steps that follow:

1. {{ product_name }} sends the OTP to the user's mobile number.
2. {{ product_name }} prompts the user to enter the OTP code.
  
    ![Authenticate with SMS OTP in {{ product_name }}]({{base_path}}/assets/img/guides/mfa/smsotp/enter-sms-otp.png){: width="300" style="border: 0.3px solid lightgrey;"}

3. If required, the user can request {{ product_name }} to resend the OTP. The new OTP invalidates the previously sent OTP.
4. The user enters the OTP and clicks **Continue**.
5. If the authentication is successful, the user can access the application.

{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version not in ["7.0.0", "7.1.0", "7.2.0"]) %}

## Allow mobile number enrollment during login

Users who don't have a mobile number in their profile can add and verify one during login. {{ product_name }} prompts for a mobile number only when SMS OTP comes after a step that verifies the user's credentials, such as **Username & Password**, and saves the number only after the user enters the OTP sent to it.

### Configure at organization level

Mobile number enrollment is disabled by default. To enable it for all applications in your organization:

1. On the {{ product_name }} Console, go to **Connections**.

2. Click on **SMS OTP** and go to the **Settings** tab.

3. Select the **Allow mobile number enrollment during login** checkbox.

4. Click **Update** to save your changes.

### Configure at application level

To turn off mobile number enrollment for a specific application when it's enabled for the organization:

1. On the {{ product_name }} Console, [enable SMS OTP](#enable-sms-otp-for-an-app) for a selected application.
2. Turn on **Conditional Authentication** by switching the toggle.
3. Add the following authentication script.

    !!! note
        The `authenticatorParams` method has been added to `executeStep(2)`, assuming that SMS OTP is configured in step 2 of the authentication process. If you have configured SMS OTP in a different step, add the `authenticatorParams` method to the relevant step.

    ``` js
    var onLoginRequest = function (context) {
      executeStep(1);
      executeStep(2, {
          authenticatorParams: {
            local: {
                'sms-otp-authenticator': {
                    'enrollUserInAuthenticationFlow': 'false'
                }
            }
          }
      }, {});
    };
    ```

4. Click **Update** to save your changes.

{% if product_name == "WSO2 Identity Server" %}

### Configure the enrollment limit

By default, a user can enter up to three different mobile numbers during a single login. To change this limit, add the following configuration to the `<IS_HOME>/repository/conf/deployment.toml` file.

```toml
[authentication.authenticator.sms_otp_local.parameters]
MobileNumberEnrollmentMaxAttempts = 5
```

{% endif %}

{% endif %}
