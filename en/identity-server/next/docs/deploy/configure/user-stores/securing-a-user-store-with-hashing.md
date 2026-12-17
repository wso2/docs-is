# Securing a JDBC User Store with Hashing

WSO2 Identity Server secures user credentials by hashing passwords before storing them in JDBC user stores. By default, WSO2 Identity Server uses the SHA-256 algorithm for JDBC user stores, while also supporting other methods such as MD5, PBKDF2, and BCRYPT. Among these, PBKDF2 and BCRYPT are the recommended modern algorithms offering built-in salting, configurable computational cost, and strong resistance against brute-force and pre-computed attacks making them ideal choices for securing user credentials in production environments.

## Available Hashing Algorithms in WSO2 Identity Server

WSO2 Identity Server provides several hashing algorithms for storing user passwords. These methods are configured by setting the **PasswordDigest** property in the user store configuration. While SHA-256 is the default for JDBC user stores, modern production environments should utilize PBKDF2 or BCRYPT due to their enhanced security features.

The table below summarizes the available values for the PasswordDigest property:

<table>
    <thead>
    <tr class="header">
    <th>Password Hash Method</th>
    <th>Description</th>
    </tr>
    </thead>
    <tbody>
    <tr class="odd">
    <td>SHA</td>
    <td> Uses SHA digest method (SHA-1 or SHA-256). If you enter only SHA for the PasswordDigest property, it is interpreted as SHA-1. Note that SHA-256 is the default digest method used by WSO2 IS for JDBC user stores if no value is explicitly configured.</td>
    </tr>
    <tr class = "odd">
    <td>MD5</td>
    <td>Uses MD5 digest method</td>
    </tr>
    <tr class="even">
    <td>PLAIN_TEXT</td>
    <td>Stores passwords in plain text</td>
    </tr>
    <tr class="even">
    <td>PBKDF2</td>
    <td>A modern, NIST-recommended key derivation function that reduces brute-force attack risks.</td>
    </tr>
    <tr class="even">
    <td>BCRYPT</td>
    <td>A modern password hashing function with built-in salting and adaptive cost factor.</td>
    </tr>
        </tbody>
    </table>

## Configuring BCRYPT and PBKDF2 Password Hashing for JDBC User Stores

This section guides you on how to configure BCRYPT and PBKDF2 hashing algorithms on primary and secondary JDBC user stores.

### For primary JDBC user store

!!! note
    PBKDF2 and BCRYPT are supported by [primary JDBC user stores](https://is.docs.wso2.com/en/7.0.0/guides/users/user-stores/primary-user-store/configure-a-jdbc-user-store/). Configure them in the deployment.toml file before initial server startup. To change the algorithm of a user store that already has users, see [Change the hashing algorithm of an existing user store](#change-the-hashing-algorithm-of-an-existing-user-store).

1. Open the deployment.toml file located in the `<IS_HOME>/repository/conf` directory.

2. Add the following configurations under the `[user_store.properties]` section. If the section does not exist, you can add it.

    PBKDF2 configuration:

    ```bash
    [user_store.properties]
    PasswordDigest = "PBKDF2"
    "Hash.Algorithm.Properties" = "{pbkdf2.iteration.count:10000, pbkdf2.dkLength:256, pbkdf2.prf:PBKDF2WithHmacSHA256}"
    ```

    BCRYPT configuration:

    ```bash
    [user_store.properties]
    PasswordDigest = "BCRYPT"
    StoreSaltedPassword = "false"
    "Hash.Algorithm.Properties" = "{bcrypt.version:2a,bcrypt.cost.factor:10}"
    ```

### For secondary JDBC user store

To configure PBKDF2 or BCRYPT in secondary JDBC user store:

1. Login to the Identity Server management console (`https://<IS_HOST>:<PORT>/console`) and [create a JDBC user store]({{base_path}}/guides/users/user-stores/configure-secondary-user-stores).

    !!! Note "Existing user stores"
        If the user store already has users, they can't sign in after you change the hashing algorithm, since their passwords were hashed with the previous one. To change the algorithm without resetting passwords, see [Change the hashing algorithm of an existing user store](#change-the-hashing-algorithm-of-an-existing-user-store). Otherwise, reset the user passwords after changing the algorithm:

        - Ask users to [reset their own passwords]({{base_path}}/guides/user-self-service/customer-self-service-portal).
        - Trigger password reset for all accounts of the user store using [admin initiated password reset]({{base_path}}/guides/users/manage-users#reset-the-users-password).

2. Navigate to  **User Attributes & Stores** > **User Stores**, select the secondary JDBC user store you have created.
3. Navigate to the **User** tab of the user store and expand the **Show more** section.
4. Edit the following properties with the values given:
    <table>
        <tr>
            <th>Property</th>
            <th>PBKDF2 Value</th>
            <th>BCRYPT Value</th>
            <th>Description</th>
        </tr>
        <tr>
            <td>Password Hashing Algorithm</td>
            <td><code>PBKDF2</code></td>
            <td><code>BCRYPT</code></td>
            <td>Name of the hashing algorithm supported by the user store.</td>
        </tr>
        <tr>
            <td>Enable Salted Passwords</td>
            <td><code>N/A</code></td>
            <td><code>false</code></td>
            <td>When set to true (which is the default and recommended value for JDBC user stores), WSO2 ensures that a unique, random salt is generated and stored along with the hashed password for every user.</td>
        </tr>
        <tr>
            <td>User Store Hashing Configurations</td>
            <td><code>{pbkdf2.iteration.count:10000, pbkdf2.dkLength:256, pbkdf2.prf:PBKDF2WithHmacSHA256} </code></td>
            <td><code>{bcrypt.version:2b,bcrypt.cost.factor:12}</code></td>
            <td>Additional parameters required for password hashing algorithm. This should be given in JSON format. Learn more about these configurations in [PBKDF2](#pbkdf2-parameters) and [BCRYPT](#bcrypt-parameters).</td>
        </tr>
    </table>

5. Click **Update** to save the configurations.

### PBKDF2 Parameters

When configuring the PBKDF2 hashing algorithm the following parameters must be specified in the configurations:

<table>
    <tr>
        <th>Parameter</th>
        <th>Parameter name</th>
        <th>Recommended Value</th>
        <th>Description</th>
    </tr>
    <tr>
        <td><code>pbkdf2.iteration.count</code></td>
        <td>Iteration count</td>
        <td><code>10000</code></td>
        <td>Number of times hashing is performed.</td>
    </tr>
    <tr>
        <td><code>pbkdf2.dkLength</code></td>
        <td>Derived Key Length</td>
        <td><code>256</code></td>
        <td>Bit length of the generated hash value.</td>
    </tr>
    <tr>
        <td><code>pbkdf2.prf</code></td>
        <td>Pseudo-Random Function </td>
        <td><code>PBKDF2WithHmacSHA256</code></td>
        <td>The key component of the PBKDF2 hashing algorithm in which the actual hashing part is done.</td>
    </tr>
</table>

!!! Note
    NIST recommends `PBKDF2WithHmacSHA256` as the pseudo-random function (prf) value, but the prf can also be changed. Some examples of possible prf values are as follows:

    - `PBKDF2WithHmacSHA512`
    - `PBKDF2WithHmacSHA256`
    - `PBKDF2WithHmacSHA1`

### BCRYPT Parameters

When configuring the BCRYPT hashing algorithm the following parameters must be specified in the configurations:

   <table>
  <thead>
    <tr class="header">
      <th >Parameter Name</th>
      <th>Description</th>
      <th>Default Value</th>
      <th>Possible Values</th>
    </tr>
  </thead>
  <tbody>
    <tr class="odd">
      <td><code>bcrypt.version</code></td>
      <td>Version of the BCRYPT algorithm</td>
      <td><code>2b</code></td>
      <td><code>2a</code> <code>2b</code> <code>2y</code></td>
    </tr>
    <tr class="even">
      <td><code>bcrypt.cost.factor</code></td>
      <td>Cost factor of the BCRYPT algorithm</td>
      <td><code>12</code></td>
      <td><code>4 - 31</code></td>
    </tr>
  </tbody>
</table>

## Change the hashing algorithm of an existing user store

By default, a JDBC user store stores only the hash of a password, not the algorithm or parameters that produced it. When you change `PasswordDigest`, or one of its parameters, existing passwords can no longer be verified.

To change the algorithm without resetting passwords, enable **self-describing password hashes**. Each new hash is then stored with the algorithm and parameters that produced it, for example:

```json
{"algorithm":"PBKDF2","hash":"<base64>","properties":{"pbkdf2.iteration.count":"10000","pbkdf2.dkLength":"256","pbkdf2.prf":"PBKDF2WithHmacSHA256"}}
```

A hash in this format is always verified with the algorithm and parameters it records, whatever the user store is currently configured with. Hashes stored before you enable the format are verified with the legacy algorithm that you declare. Optionally, outdated hashes can be upgraded to the configured algorithm when users sign in.

### Properties

<table>
    <tr>
        <th>Property</th>
        <th>Default</th>
        <th>Description</th>
    </tr>
    <tr>
        <td><code>EnableSelfDescribingPasswordHash</code></td>
        <td><code>false</code></td>
        <td>Stores new hashes with the algorithm and parameters that produced them, and verifies each hash with the values it records.</td>
    </tr>
    <tr>
        <td><code>LegacyPasswordDigest</code></td>
        <td>-</td>
        <td>Algorithm of the hashes stored before the format was enabled. If not set, the configured <code>PasswordDigest</code> is used.</td>
    </tr>
    <tr>
        <td><code>LegacyHashAlgorithmProperties</code></td>
        <td>-</td>
        <td>Parameters of the hashes stored before the format was enabled, in JSON format, e.g. <code>{"pbkdf2.iteration.count":"5000"}</code>. Needed only if they differ from the algorithm's defaults, or, when the algorithm hasn't changed, from the configured <code>Hash.Algorithm.Properties</code>.</td>
    </tr>
    <tr>
        <td><code>EnablePasswordHashUpgrade</code></td>
        <td><code>false</code></td>
        <td>After a successful sign-in, rewrites a hash that was made with another algorithm or other parameters using the configured ones. Works only when <code>EnableSelfDescribingPasswordHash</code> is <code>true</code>.</td>
    </tr>
</table>

### Change the algorithm

The following example moves a primary user store from SHA-256 to PBKDF2.

1. Open the `deployment.toml` file located in the `<IS_HOME>/repository/conf` directory.

2. Enable the format and declare the current algorithm as the legacy one. Don't change `PasswordDigest` yet.

    ```toml
    [user_store.properties]
    PasswordDigest = "SHA-256"
    EnableSelfDescribingPasswordHash = true
    LegacyPasswordDigest = "SHA-256"
    ```

    If the existing hashes were made with another algorithm or with non-default parameters, set `LegacyPasswordDigest` to that algorithm and add `LegacyHashAlgorithmProperties` to the same section. For example, if the existing hashes are PBKDF2 with 5000 iterations, use these lines in place of `LegacyPasswordDigest = "SHA-256"`:

    ```toml
    LegacyPasswordDigest = "PBKDF2"
    LegacyHashAlgorithmProperties = "{\"pbkdf2.iteration.count\":\"5000\"}"
    ```

3. Restart the server. Existing users sign in as before, and new passwords are stored in the self-describing format.

4. Change `PasswordDigest` to the new algorithm and enable the upgrade. Keep the `LegacyPasswordDigest` and `LegacyHashAlgorithmProperties` values from step 2.

    ```toml
    [user_store.properties]
    PasswordDigest = "PBKDF2"
    "Hash.Algorithm.Properties" = "{pbkdf2.iteration.count:10000, pbkdf2.dkLength:256, pbkdf2.prf:PBKDF2WithHmacSHA256}"
    EnableSelfDescribingPasswordHash = true
    LegacyPasswordDigest = "SHA-256"
    EnablePasswordHashUpgrade = true
    ```

5. Restart the server. Each user's hash is rewritten with PBKDF2 the next time they sign in successfully. Users don't need to take any action.

!!! tip "Secondary JDBC user stores"
    The console doesn't show these properties. To set them on a secondary JDBC user store, add them to the user store's configuration file. For the super tenant, the file is in the `<IS_HOME>/repository/deployment/server/userstores/` directory. For a tenant, it is in the `<IS_HOME>/repository/tenants/<tenant-id>/userstores/` directory. For example:

    ```xml
    <Property name="EnableSelfDescribingPasswordHash">true</Property>
    <Property name="LegacyPasswordDigest">SHA-256</Property>
    ```

!!! note
    - Keep `EnableSelfDescribingPasswordHash` enabled once it is enabled. If you disable it, passwords stored in the self-describing format can no longer be verified.
    - Keep `LegacyPasswordDigest` and `LegacyHashAlgorithmProperties` while any hash from before the format remains. Users who never sign in are not upgraded. To find them, count the hashes that are not in the format:

        {% raw %}
        ```sql
        SELECT COUNT(*) FROM UM_USER WHERE UM_USER_PASSWORD NOT LIKE '{%';
        ```
        {% endraw %}

    - In a cluster, apply the same configuration to all nodes and restart them together.
    - The upgrade is skipped for read-only user stores and for user stores that don't store salts (`StoreSaltedPassword = false`).
    - A custom JDBC user store that stores passwords in its own scheme, for example by overriding `preparePassword`, must override `validateLegacyPassword` to verify those passwords before you enable `EnableSelfDescribingPasswordHash`. Otherwise, its existing users can't sign in. To store new passwords in the self-describing format, remove the `preparePassword` override. With `EnablePasswordHashUpgrade` enabled, existing passwords are rewritten in that format after a successful sign-in.
    - No database schema change is needed with the recommended parameters. A larger `pbkdf2.dkLength` produces a longer value, so before you increase it, confirm that `UM_USER_PASSWORD` can store it.
