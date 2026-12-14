# Configure post-quantum TLS

As quantum computing becomes a reality, traditional public key algorithms like RSA and ECC grow increasingly vulnerable. {{ product_name }} mitigates this issue by supporting **Post-Quantum Cryptography (PQC)** through hybrid key exchange algorithms, specifically the [X25519MLKEM768](https://datatracker.ietf.org/doc/draft-ietf-tls-ecdhe-mlkem) hybrid key agreement algorithm.

A hybrid key agreement algorithm combines a classical algorithm with a post-quantum algorithm to establish a shared secret. This approach keeps communication secure even if one algorithm is compromised, helping systems transition seamlessly to post-quantum cryptography.

{{ product_name }} supports two ways to enable post-quantum TLS:

- [Use the Bouncy Castle provider](#use-the-bouncy-castle-provider): secures both inbound and outbound connections and needs no native libraries.
- [Use OpenSSL](#use-openssl): secures inbound connections only and needs native libraries.

## Use the Bouncy Castle provider

!!! note
    This method is available from **update level 7.1.0.XX** onwards. See the instructions on [updating WSO2 products](https://updates.docs.wso2.com/en/latest/).

This method secures both:

- Inbound connections: Between clients (like browsers or apps) and the server.
- Outbound connections: Between the server and other external services.

To enable it,

1. Shut down the {{product_name}} instance if running.

2. Add the following configuration to the `<IS_HOME>/repository/conf/deployment.toml` file:

    ```toml
    [transport.https.client]
    provider_name = "BC"

    [transport.https.sslHostConfig.properties]
    protocols="TLSv1.2+TLSv1.3"
    ```

3. Restart the server.

!!! note
    Some outbound TLS connections may omit the Server Name Indication (SNI) extension when the Bouncy Castle (BC) provider is enabled, causing certain servers to reject the handshake.

    To resolve this, add the following system property at server startup:

    === "Linux/Mac OS"
        ``` bash
        sh wso2server.sh -Dorg.bouncycastle.jsse.client.assumeOriginalHostName=true
        ```

    === "Windows"
        ``` bash
        wso2server.bat -Dorg.bouncycastle.jsse.client.assumeOriginalHostName=true
        ```

    Note that this may expose connections to **man-in-the-middle (MITM) attacks** if the name service is not trustworthy.

To disable post-quantum TLS, remove the configuration you added and restart the server.

## Use OpenSSL

{% include "../../../../../includes/deploy/security/configure-post-quantum-tls/post-quantum-inbound.md" %}
