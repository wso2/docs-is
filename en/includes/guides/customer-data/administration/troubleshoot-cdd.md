{% if product_name == "WSO2 Identity Server" %}

<span id="debug-cdd"></span>
<span id="debug-the-customer-data-directory"></span>
<span id="debug-customer-data-directory"></span>

# Troubleshoot CDD

When the Customer Data Directory (CDD) does not behave as you expect, start with its logs. If the logs do not explain the behavior, run CDD under a debugger and step through its code.

## Find the logs

The shipped configuration writes all logs to the console where you started CDD. To also write them to files, set `log.outputs.file.enabled` to `true` in `<CDD_HOME>/repository/conf/deployment.yaml`, and restart CDD:

```yaml
log:
  outputs:
    file:
      enabled: true
```

CDD then writes these files. They are in `<CDD_HOME>/repository/logs`.

| File | Content |
| --- | --- |
| `cdd.log` | The application log: what the server and its workers do. |
| `http_access.log` | The access log: one record for each HTTP request. |
| `audit.log` | The audit log: who changed which resource, and with what outcome. |

## Log at DEBUG level

Start CDD with `--debug` to log at `DEBUG` level until the next restart.

```bash
bin/start.sh --debug        # bin\start.bat --debug on Windows
```

To change the level for every start, set the `LOG_LEVEL` environment variable to `DEBUG`, `INFO`, `WARN`, or `ERROR` before you start CDD. Without it, CDD logs at `INFO` level. The level applies to the application log only. The shipped `deployment.yaml` reads the level from this variable with `log.app.level: "${LOG_LEVEL}"`. If you replace that value with a fixed level, `--debug` no longer changes the level.

To follow one request through the logs, send it with an `X-Correlation-ID` header. CDD also accepts `X-Request-ID`. An ID can be up to 64 letters, digits, `.`, `_`, or `-`. For a request without a valid ID, CDD generates one.

CDD returns the ID in the `X-Correlation-ID` response header. It also writes the ID as `correlation_id` on the request's access log record and on the audit records of any changes the request makes.

For a call that the {{ product_name }} Console makes to CDD, find the call in the **Network** tab of the browser's developer tools. Then search the CDD logs for its `X-Correlation-ID` response header.

## Run CDD under a debugger

Start CDD with `--debug` and a port. CDD then also runs under [Delve](https://github.com/go-delve/delve){: target="_blank"}, the Go debugger, which listens on that port for VS Code or GoLand to attach. You can then set breakpoints, step through the code, and inspect variables.

!!! warning
    Use this mode only on a development or test machine, never on a production server. Anyone who can connect to the debugger port can run code as CDD. CDD binds the port to `127.0.0.1` only.

### Before you begin

- Install Go on the machine that runs CDD. CDD uses it to set up Delve the first time you start it in this mode.
- Get the CDD source code at the version of your pack, so that the code you step through matches the code that runs:

    ```bash
    git clone https://github.com/wso2/identity-customer-data-service.git
    cd identity-customer-data-service
    git checkout <version>      # the value in the pack's version.txt, for example v1.0.0-RC1
    ```

- Install VS Code with the Go extension, or GoLand.
- On macOS, install the Xcode Command Line Tools. If macOS asks for your password when the debugger starts, run `sudo DevToolsSecurity -enable` once.

### Start CDD

```bash
bin/start.sh --debug 2345       # bin\start.bat --debug 2345 on Windows
```

The first time, CDD sets up Delve for you: it prints `Installing Delve for debugging`, downloads and builds Delve with Go, and keeps it in the `tools` directory of the pack. This takes up to a minute, and later starts reuse it. If Delve is already installed on the machine, CDD uses that one instead.

CDD then logs at `DEBUG` level, and Delve listens on `127.0.0.1:2345`. CDD starts right away and does not wait for a debugger. Press Ctrl+C to stop both.

!!! note "If CDD cannot set up Delve"
    CDD needs Go, and access to the Go module proxy, to set up Delve. If either is missing, CDD stops with a message that says so:

    - **No access to the Go module proxy:** set `GOPROXY` to a Go module proxy that your network allows, such as your organization's, and start CDD again.
    - **No Go:** install Delve from a package manager, for example `brew install delve` on macOS, and start CDD again.

    CDD looks for Delve on the `PATH` first, then in `<CDD_HOME>/tools`. When Go is installed, it also looks in Go's bin directory (`~/go/bin` by default), where `go install` puts it.

### Attach a debugger

You can attach, detach, and attach again while CDD runs.

=== "VS Code"

    1. Open the CDD source code in VS Code.
    2. Open **Run and Debug**, select **Attach to a CDD pack**, and press F5. The repository defines this configuration in `.vscode/launch.json`.
    3. Set a breakpoint in the code, and send a request that reaches it.

    Press F10 to step over, F11 to step into, and F5 to continue. **Disconnect** leaves CDD running.

=== "GoLand"

    1. Open the CDD source code in GoLand.
    2. Go to **Run** > **Edit Configurations**, and add a **Go Remote** configuration with **Host** `127.0.0.1` and **Port** `2345`.
    3. Run the configuration in **Debug** mode.

    The pack is built from a different directory than your copy of the source code. If a breakpoint on a line does not take effect, set it on the function name instead.

### What to expect

- **Some variables cannot be read.** The pack contains an optimized build. Breakpoints and the call stack work, but some variables show as `optimized away`, and stepping can skip lines.
- **Paused requests fail.** CDD drops a response that it cannot send within 15 seconds, and the clock keeps running while a request is paused at a breakpoint. The client then gets an error such as `HTTP/2 stream was not closed cleanly`. The {{ product_name }} and the Console also time out on their calls to CDD. Send the request again when you are done.
- **Ctrl+C stops CDD at once.** CDD does not go through its graceful shutdown in this mode.

{% endif %}
