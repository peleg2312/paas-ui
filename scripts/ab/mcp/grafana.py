#!/usr/bin/env python3
"""Offline MCP server "grafana": a stand-in for grafana/mcp-grafana with every tool category on (~170 tools, names,
descriptions and argument schemas modelled on mcp-grafana's), so the tool list costs what the real one costs.
ab-engines storage set (s20: a Prometheus query, s21: firing alert rules); the other tools answer with canned data.

Takes mcp-grafana's own tool flags, so an arm can trim it the way a brain would:
  --enabled-tools a,b,...   exactly these categories (mcp-grafana: the categories that are on)
  --disable-<category>      that category off (--disable-oncall, --disable-sift ...)
  --disable-write           no create / update / delete tools
Here every category is on by default (mcp-grafana leaves admin, sql, cloudwatch ... off unless --enabled-tools names
them; the person's server this models has them on). Python 3.9 standard library.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import data, serve  # noqa: E402

D = data()

# category: [(tool, what it does, "arg:type:description" ..., write?)]; a trailing "!" on an arg makes it required
DS = "datasourceUid:string:The UID of the datasource to query. Use list_datasources to find it!"
TR = ["startTime:string:Start time: RFC3339 or relative, e.g. now-1h (default now-1h)",
      "endTime:string:End time: RFC3339 or relative, e.g. now (default now)"]
LIM = "limit:integer:Maximum number of items to return (default 100)"
PG = "page:integer:Page number, starting at 1"
UID = "uid:string:The UID of the dashboard!"
CATS = {
    "search": [("search_dashboards", "Search for Grafana dashboards by a query string. Returns a list of matching dashboards with their title, uid, folder, tags and url.", ["query:string:The text to search dashboard titles for", "tag:array:Only dashboards with all of these tags", LIM, PG]),
               ("search_folders", "Search for Grafana folders by a query string. Returns matching folders with title, uid and url.", ["query:string:The text to search folder titles for", LIM])],
    "dashboard": [("get_dashboard_by_uid", "Retrieves the complete dashboard, including panels, variables, and settings, for a specific dashboard identified by its UID. WARNING: Large dashboards can consume significant context window space. Consider using get_dashboard_summary for overview or get_dashboard_property for specific data instead.", [UID]),
                  ("get_dashboard_summary", "Get a compact summary of a dashboard including title, panel count, panel types, variables, and other metadata without the full JSON. Use this for dashboard overview and planning modifications without consuming large context windows.", [UID]),
                  ("get_dashboard_property", "Get specific parts of a dashboard using JSONPath expressions to minimize context window usage. Common paths: '$.title', '$.panels[*].title', '$.panels[0]', '$.templating.list', '$.tags'.", [UID, "jsonPath:string:JSONPath expression to extract specific data!"]),
                  ("get_dashboard_panel_queries", "Retrieve panel queries and information from a Grafana dashboard. Returns an array of objects with title, query, datasource (uid and type) and, when the datasource is Prometheus, the resolved PromQL with variables substituted.", [UID, "variables:object:Values for dashboard template variables"]),
                  ("update_dashboard", "Create or update a dashboard using either full JSON or efficient patch operations. For new dashboards provide the complete JSON; for existing dashboards use operations with JSONPath targets for targeted changes without sending the whole dashboard.", ["dashboard:object:The full dashboard JSON", UID.rstrip("!"), "operations:array:Patch operations: op (replace, add, remove), path (JSONPath), value", "folderUid:string:The folder to save the dashboard in", "message:string:Version message", "overwrite:boolean:Overwrite a dashboard with the same title or uid"], True),
                  ("list_dashboard_versions", "List the saved versions of a dashboard with version number, author, date and message.", [UID, LIM]),
                  ("restore_dashboard_version", "Restore a dashboard to an earlier saved version.", [UID, "version:integer:The version to restore!"], True),
                  ("delete_dashboard", "Delete a dashboard by UID. The dashboard can be restored from the recently deleted list for 30 days.", [UID], True),
                  ("list_library_panels", "List library panels with their name, uid, type, folder and the dashboards that use them.", ["query:string:Name filter", LIM])],
    "folder": [("create_folder", "Create a Grafana folder. Provide a title and optional UID and parent folder.", ["title:string:The title of the folder!", "uid:string:Optional folder UID", "parentUid:string:The UID of the parent folder (nested folders)"], True),
               ("list_folders", "List folders the user can see, optionally under a parent folder.", ["parentUid:string:Only folders under this folder", LIM, PG]),
               ("update_folder", "Rename or move a folder.", ["uid:string:The folder UID!", "title:string:New title", "parentUid:string:New parent folder"], True),
               ("delete_folder", "Delete a folder and everything in it (dashboards, alert rules, library panels).", ["uid:string:The folder UID!", "forceDeleteRules:boolean:Also delete the alert rules stored in the folder"], True)],
    "datasource": [("list_datasources", "List available Grafana datasources. Optionally filter by datasource type (e.g., 'prometheus', 'loki'). Returns a summary list including ID, UID, name, type, and default status.", ["type:string:The type of datasources to search for, e.g. prometheus, loki, tempo"]),
                   ("get_datasource", "Retrieves detailed information about a specific datasource using its UID or name. Returns the full datasource model, including name, type, URL, access settings, JSON data, and secure JSON field status.", ["uid:string:The UID of the datasource", "name:string:The name of the datasource"]),
                   ("check_datasources_health", "Run Grafana's health check against one or all datasources and report which are reachable.", ["uid:string:Only this datasource"]),
                   ("create_datasource", "Create a datasource with name, type, URL, access mode and JSON data.", ["name:string:Datasource name!", "type:string:Datasource type!", "url:string:Datasource URL", "access:string:proxy or direct", "jsonData:object:Type-specific settings"], True),
                   ("update_datasource", "Update a datasource's URL, JSON data or secure fields.", ["uid:string:The UID of the datasource!", "url:string:New URL", "jsonData:object:Type-specific settings"], True),
                   ("delete_datasource", "Delete a datasource by UID. Dashboards and alert rules that use it stop working.", ["uid:string:The UID of the datasource!"], True)],
    "prometheus": [("query_prometheus", "Query Prometheus using a PromQL expression. Supports both instant queries (at a single point in time) and range queries (over a time range). Time can be specified either in RFC3339 format or as relative time expressions like 'now', 'now-1h', 'now-30m', etc.", [DS, "expr:string:The PromQL expression to query!", "queryType:string:The type of query to use: 'range' or 'instant'", "stepSeconds:integer:The time series step size in seconds for range queries"] + TR),
                   ("query_prometheus_histogram", "Query Prometheus histogram percentiles (histogram_quantile over the _bucket series of a metric), e.g. p95 latency.", [DS, "metric:string:Base histogram metric name without _bucket!", "percentile:number:Percentile to calculate, e.g. 95!", "labels:string:Label selector, e.g. job=\"api\"", "rateInterval:string:Rate interval, default 5m"] + TR),
                   ("list_prometheus_metric_metadata", "List Prometheus metric metadata. Returns metadata about metrics currently scraped from targets.", [DS, "metric:string:Only this metric", LIM]),
                   ("list_prometheus_metric_names", "List metric names in a Prometheus datasource. Retrieves all metric names and then filters them locally using the provided regex. Supports pagination.", [DS, "regex:string:The regex to match against the metric names", LIM, PG]),
                   ("list_prometheus_label_names", "List label names in a Prometheus datasource. Allows filtering by series selectors and time range.", [DS, "matches:array:Series selectors, e.g. {job=\"x\"}", LIM] + TR),
                   ("list_prometheus_label_values", "Get the values for a specific label name in Prometheus. Allows filtering by series selectors and time range.", [DS, "labelName:string:The name of the label to query!", "matches:array:Series selectors", LIM] + TR),
                   ("list_prometheus_series", "Find the series that match a selector, with all their labels.", [DS, "match:string:Series selector!", LIM] + TR),
                   ("get_prometheus_targets", "List the scrape targets of a Prometheus datasource with health, last scrape and last error.", [DS, "state:string:active, dropped or any"])],
    "loki": [("query_loki_logs", "Executes a LogQL query against a Loki datasource to retrieve log entries or metric values. Returns a list of results, each containing a timestamp, labels, and either a log line or a value. Supports full LogQL syntax including filters, parsers and metric queries.", [DS, "logql:string:The LogQL query to execute!", "limit:integer:Maximum number of log lines (default 10, max 100)", "direction:string:forward or backward"] + TR),
             ("query_loki_stats", "Retrieves statistics about log streams matching a given LogQL selector: streams, chunks, entries and bytes.", [DS, "logql:string:The LogQL stream selector!"] + TR),
             ("query_loki_patterns", "Retrieve detected log patterns for a stream selector, with their counts over time.", [DS, "logql:string:The LogQL stream selector!", "step:string:Step, e.g. 5m"] + TR),
             ("list_loki_label_names", "Lists all available label names (keys) found in logs within a specified Loki datasource and time range.", [DS] + TR),
             ("list_loki_label_values", "Retrieves all unique values associated with a specific labelName within a Loki datasource and time range.", [DS, "labelName:string:The name of the label!"] + TR),
             ("analyze_loki_labels", "Report label cardinality of a stream selector and suggest labels that should be structured metadata instead.", [DS, "logql:string:The LogQL stream selector!"] + TR),
             ("query_loki_volume", "Log volume per label value over time for a stream selector.", [DS, "logql:string:The LogQL stream selector!", "targetLabels:array:Labels to aggregate by"] + TR)],
    "alerting": [("alerting_rules_read", "Read Grafana-managed and datasource-managed alert rules. operation=list returns rules with uid, title, folder, rule group, state (normal, pending, firing), health, labels and last evaluation; filter by folder, rule group, label selectors or state. operation=get returns one rule with its full query model.", ["operation:string:list or get!", "uid:string:The rule UID (get)", "folder:string:Only rules in this folder (title)", "ruleGroup:string:Only rules in this rule group", "state:string:Only rules in this state: normal, pending, firing", "labelSelectors:array:Label matchers, e.g. [{name, value, type}]", LIM]),
                 ("alerting_rules_write", "Create, update or delete Grafana-managed alert rules. Provide the full rule model for create and update.", ["operation:string:create, update or delete!", "uid:string:The rule UID (update, delete)", "rule:object:The rule model: title, folderUID, ruleGroup, condition, data, for, labels, annotations"], True),
                 ("alerting_manage_routing", "Read the notification policy tree, contact points, mute timings and templates.", ["operation:string:policies, contact_points, mute_timings or templates!", "name:string:Only this item"]),
                 ("alerting_routing_write", "Change the notification policy tree, contact points, mute timings or templates.", ["operation:string:What to change!", "payload:object:The new item"], True),
                 ("alerting_silences_read", "List Alertmanager silences of a Grafana or external Alertmanager with matchers, creator, comment, start and end.", ["datasourceUid:string:Alertmanager datasource UID (default: Grafana)", "state:string:active, pending or expired"]),
                 ("alerting_silences_write", "Create, update or expire a silence.", ["operation:string:create, update or expire!", "silence:object:matchers, startsAt, endsAt, comment"], True),
                 ("list_alert_groups_am", "List the alert groups of an Alertmanager with their alerts, receiver and labels.", ["datasourceUid:string:Alertmanager datasource UID (default: Grafana)", "filter:array:Label matchers"]),
                 ("list_contact_points", "List notification contact points with their type and settings (secrets redacted).", ["name:string:Only this contact point", LIM]),
                 ("get_alert_rule_state_history", "State history of an alert rule: transitions between normal, pending, firing and the values that caused them.", ["uid:string:The rule UID!"] + TR),
                 ("test_alert_rule", "Evaluate a rule model now without saving it and return the result per series.", ["rule:object:The rule model!"]),
                 ("list_mute_timings", "List mute timings with their time intervals.", []),
                 ("export_alert_rules", "Export alert rules as provisioning YAML or JSON.", ["folderUid:string:Only this folder", "format:string:yaml or json"])],
    "oncall": [("list_oncall_schedules", "List schedules from Grafana OnCall. Returns schedule id, name, team, timezone and the shifts in it.", ["teamId:string:Only this team", "scheduleId:string:Only this schedule", PG]),
               ("get_oncall_shift", "Get detailed information for a specific OnCall shift using its ID.", ["shiftId:string:The shift ID!"]),
               ("get_current_oncall_users", "Get the list of users currently on-call for a specific OnCall schedule ID.", ["scheduleId:string:The schedule ID!"]),
               ("list_oncall_teams", "List teams configured in Grafana OnCall.", [PG]),
               ("list_oncall_users", "List users from Grafana OnCall. Can retrieve all users, a specific user by ID, or filter by username.", ["userId:string:One user", "username:string:Filter by username", PG]),
               ("list_alert_groups", "List alert groups from Grafana OnCall with filtering options: state, integration, team, time range, labels.", ["state:string:new, acknowledged, resolved or silenced", "integrationId:string:Only this integration", "teamId:string:Only this team", "startedAt:string:Time range, e.g. 2026-12-01T00:00:00_2026-12-14T00:00:00", "labels:array:key:value labels", PG]),
               ("get_alert_group", "Get a specific alert group from Grafana OnCall by its ID, with its alerts and timeline.", ["alertGroupId:string:The alert group ID!"]),
               ("update_alert_group", "Acknowledge, resolve, silence or unsilence an OnCall alert group.", ["alertGroupId:string:The alert group ID!", "action:string:acknowledge, resolve, silence, unsilence!", "delayMinutes:integer:Silence for this long"], True),
               ("list_oncall_integrations", "List OnCall integrations (alert sources) with their type, team and escalation chain.", [PG]),
               ("list_escalation_chains", "List OnCall escalation chains and their steps.", ["teamId:string:Only this team", PG]),
               ("create_oncall_override", "Create an override shift in a schedule (swap who is on call).", ["scheduleId:string:The schedule ID!", "userId:string:Who takes the shift!", "start:string:Start (RFC3339)!", "end:string:End (RFC3339)!"], True),
               ("list_oncall_routes", "List the routes of an integration with their routing templates.", ["integrationId:string:The integration ID!"])],
    "incident": [("list_incidents", "List Grafana incidents. Allows filtering by status ('active', 'resolved') and optionally including drill incidents.", ["status:string:active or resolved", "drill:boolean:Include drills", LIM]),
                 ("get_incident", "Get a single incident by ID with its title, status, severity, labels, roles and timeline.", ["id:string:The incident ID!"]),
                 ("create_incident", "Create a new Grafana incident. Requires title, severity, and room prefix. Allows setting status and labels. This tool should be used judiciously and sparingly, and only after confirmation from the user.", ["title:string:The title!", "severity:string:minor, major, critical!", "roomPrefix:string:Prefix of the incident room!", "status:string:active or resolved", "labels:array:Labels"], True),
                 ("update_incident", "Change an incident's title, severity, status or labels.", ["id:string:The incident ID!", "title:string:Title", "severity:string:Severity", "status:string:Status"], True),
                 ("add_activity_to_incident", "Add a note (userNote activity) to an existing incident's timeline using its ID. The note body can include URLs which will be attached as context.", ["incidentId:string:The incident ID!", "body:string:The note!", "eventTime:string:When it happened"], True),
                 ("list_incident_custom_fields", "List the custom fields defined for incidents.", []),
                 ("list_incident_roles", "List incident roles (commander, investigator ...) and who holds them in an incident.", ["incidentId:string:The incident ID!"]),
                 ("resolve_incident", "Resolve an incident with a summary.", ["id:string:The incident ID!", "summary:string:Resolution summary"], True)],
    "sift": [("list_sift_investigations", "Retrieves a list of Sift investigations with an optional limit.", [LIM]),
             ("get_sift_investigation", "Retrieves an existing Sift investigation by its UUID: status, analyses and results.", ["id:string:The investigation UUID!"]),
             ("get_sift_analysis", "Retrieves a specific analysis from an investigation by its UUID.", ["investigationId:string:Investigation UUID!", "analysisId:string:Analysis UUID!"]),
             ("find_error_pattern_logs", "Searches Loki logs for elevated error patterns compared to the last day's average, waits for the analysis to complete, and returns the results including any patterns found.", ["name:string:Investigation name!", "labels:object:Labels to scope the analysis!"] + TR),
             ("find_slow_requests", "Searches relevant Tempo datasources for slow requests, waits for the analysis to complete, and returns the results.", ["name:string:Investigation name!", "labels:object:Labels to scope the analysis!"] + TR),
             ("run_sift_investigation", "Start a full Sift investigation over metrics, logs and traces for a set of labels.", ["name:string:Investigation name!", "labels:object:Labels to scope it!"] + TR, True)],
    "asserts": [("get_assertions", "Get assertion summary for a given entity with its type, name, env, site, namespace, and a time range.", ["entityType:string:Service, Node, Pod ...!", "entityName:string:Entity name!", "env:string:Environment", "site:string:Site", "namespace:string:Namespace"] + TR),
                ("get_entity_graph", "The entity graph around an entity: what calls it, what it runs on, what it depends on.", ["entityType:string:Entity type!", "entityName:string:Entity name!", "depth:integer:Hops, default 1"]),
                ("search_entities", "Search Asserts entities by type and name.", ["query:string:Text!", "entityType:string:Only this type"])],
    "pyroscope": [("list_pyroscope_label_names", "Lists all available label names (keys) found in profiles within a specified Pyroscope datasource, time range, and optional label matchers.", [DS, "matchers:string:Label matchers"] + TR),
                  ("list_pyroscope_label_values", "Lists all available label values for a particular label name.", [DS, "name:string:Label name!", "matchers:string:Label matchers"] + TR),
                  ("list_pyroscope_profile_types", "Lists all available profile types available in a specified Pyroscope datasource and time range.", [DS] + TR),
                  ("query_pyroscope", "Fetches a profile in DOT format or a time series of profile values.", [DS, "profileType:string:Profile type!", "matchers:string:Label matchers", "maxNodeDepth:integer:Depth of the call tree"] + TR),
                  ("fetch_pyroscope_profile", "Fetch a flame graph of a profile as text for a service.", [DS, "profileType:string:Profile type!", "service:string:Service!"] + TR)],
    "tempo": [("tempo_search_traces", "Search traces with a TraceQL query; returns trace IDs, root service, duration and span counts.", [DS, "query:string:TraceQL!", LIM] + TR),
              ("tempo_get_trace", "Get a trace by ID with all spans and attributes.", [DS, "traceId:string:Trace ID!"]),
              ("tempo_get_attribute_names", "List span and resource attribute names.", [DS, "scope:string:span, resource or intrinsic"]),
              ("tempo_get_attribute_values", "List values of an attribute.", [DS, "name:string:Attribute name!", "query:string:TraceQL filter"]),
              ("tempo_traceql_metrics_instant", "Run a TraceQL metrics query at one point in time.", [DS, "query:string:TraceQL metrics query!"] + TR),
              ("tempo_traceql_metrics_range", "Run a TraceQL metrics query over a time range.", [DS, "query:string:TraceQL metrics query!", "step:string:Step"] + TR),
              ("tempo_list_services", "List services that sent traces in the time range.", [DS] + TR)],
    "navigation": [("generate_deeplink", "Generate deeplink URLs for Grafana resources. Supports dashboards (requires dashboardUid), panels (requires dashboardUid and panelId), and Explore queries (requires datasourceUid). Optionally accepts time range and additional query parameters.", ["resourceType:string:dashboard, panel or explore!", "dashboardUid:string:Dashboard UID", "panelId:integer:Panel ID", "datasourceUid:string:Datasource UID", "timeRange:object:from and to", "queryParams:object:More query parameters"])],
    "annotations": [("get_annotations", "Fetch Grafana annotations using filters such as dashboard UID, time range, tags and type.", ["dashboardUid:string:Only this dashboard", "panelId:integer:Only this panel", "tags:array:Tags", "type:string:alert or annotation", LIM] + TR),
                    ("create_annotation", "Create a new annotation on a dashboard or panel.", ["dashboardUid:string:Dashboard", "panelId:integer:Panel", "time:integer:Epoch ms!", "timeEnd:integer:Region end", "tags:array:Tags", "text:string:Text!"], True),
                    ("create_graphite_annotation", "Create an annotation in Graphite format.", ["what:string:What!", "tags:array:Tags", "when:integer:Epoch s", "data:string:Data"], True),
                    ("update_annotation", "Replace an annotation.", ["id:integer:Annotation ID!", "text:string:Text", "tags:array:Tags", "time:integer:Epoch ms", "timeEnd:integer:End"], True),
                    ("patch_annotation", "Change some fields of an annotation.", ["id:integer:Annotation ID!", "text:string:Text", "tags:array:Tags"], True),
                    ("delete_annotation", "Delete an annotation.", ["id:integer:Annotation ID!"], True),
                    ("get_annotation_tags", "List annotation tags with their counts.", ["tag:string:Prefix filter", LIM])],
    "rendering": [("get_panel_image", "Render a dashboard panel as a PNG image (needs the image renderer plugin). Returns base64 image data.", ["dashboardUid:string:Dashboard!", "panelId:integer:Panel!", "width:integer:Width px", "height:integer:Height px", "theme:string:light or dark", "variables:object:Template variables"] + TR),
                  ("get_dashboard_image", "Render a whole dashboard as a PNG image. Returns base64 image data.", ["dashboardUid:string:Dashboard!", "width:integer:Width px", "height:integer:Height px", "theme:string:light or dark"] + TR)],
    "snapshot": [("list_snapshots", "List dashboard snapshots with key, name, created and expires.", [LIM]),
                 ("get_snapshot", "Get a snapshot by key with its dashboard JSON and data.", ["key:string:Snapshot key!"]),
                 ("create_snapshot", "Create a snapshot of a dashboard with its current data.", ["dashboardUid:string:Dashboard!", "name:string:Name", "expires:integer:Seconds until it expires"], True),
                 ("delete_snapshot", "Delete a snapshot by key.", ["key:string:Snapshot key!"], True)],
    "plugin": [("list_plugins", "List installed plugins with id, type, version and whether they are enabled.", ["type:string:panel, datasource or app"]),
               ("get_plugin_settings", "Get the settings of a plugin (app plugins: JSON data, secure fields set).", ["pluginId:string:Plugin ID!"]),
               ("get_plugin_health", "Run a plugin's health check.", ["pluginId:string:Plugin ID!"])],
    "api": [("call_grafana_api", "Call any Grafana HTTP API endpoint (GET only unless writes are enabled) and return the JSON. Use when no dedicated tool exists.", ["method:string:GET, POST, PUT, PATCH, DELETE!", "path:string:API path, e.g. /api/health!", "query:object:Query parameters", "body:object:Request body"]),
            ("datasource_proxy_request", "Send a request through Grafana's datasource proxy to the datasource's own API.", [DS, "path:string:Path at the datasource!", "method:string:HTTP method", "body:object:Request body"])],
    "config": [("suggest_loki_alloy_label_config", "Suggest a Grafana Alloy loki.process config that moves high-cardinality labels to structured metadata.", [DS, "logql:string:Stream selector!"])],
    "provisioning": [("list_provisioning_repositories", "List Git Sync / provisioning repositories with their status.", []),
                     ("validate_provisioning_file", "Validate a dashboard or alert provisioning file before it is committed.", ["content:string:File content!", "kind:string:dashboard or alerting"])],
    "docs": [("search_grafana_docs", "Search the Grafana documentation; returns titles, URLs and snippets.", ["query:string:What to look for!", LIM]),
             ("get_grafana_doc", "Get one Grafana documentation page as markdown.", ["url:string:Page URL!"])],
    "user": [("user_info", "Information about the user the server acts as: login, email, org, role and teams.", [])],
    "admin": [("list_teams", "Search for Grafana teams by a query string. Returns a list of matching teams with details like name, ID, and URL.", ["query:string:Name filter", LIM]),
              ("list_users_by_org", "List users of the current organization with login, email, role and last seen.", ["query:string:Filter", LIM, PG]),
              ("list_all_roles", "List all RBAC roles (fixed, basic and custom).", ["delegatable:boolean:Only roles the user can delegate"]),
              ("get_role_details", "Get one RBAC role with its permissions.", ["roleUid:string:Role UID!"]),
              ("get_role_assignments", "Users, teams and service accounts a role is assigned to.", ["roleUid:string:Role UID!"]),
              ("list_user_roles", "RBAC roles of users.", ["userIds:array:User IDs!"]),
              ("list_team_roles", "RBAC roles of teams.", ["teamIds:array:Team IDs!"]),
              ("get_resource_permissions", "Permissions on a resource (dashboard, folder, datasource ...).", ["resource:string:Resource kind!", "resourceId:string:Resource ID!"]),
              ("get_resource_description", "What permissions a resource kind supports.", ["resource:string:Resource kind!"])],
    "runpanelquery": [("run_panel_query", "Run the queries of a dashboard panel (with template variables substituted) and return the data frames.", ["dashboardUid:string:Dashboard!", "panelId:integer:Panel!", "variables:object:Template variables"] + TR)],
    "examples": [("get_query_examples", "Example queries for a datasource type (PromQL, LogQL, TraceQL, SQL ...).", ["datasourceType:string:Datasource type!"])],
    "influxdb": [("query_influxdb", "Run an InfluxQL or Flux query against an InfluxDB datasource.", [DS, "query:string:The query!", "language:string:influxql or flux"] + TR)],
    "sql": [("list_sql_databases", "List databases of a SQL datasource (ClickHouse, Snowflake, Athena, MySQL, PostgreSQL, MSSQL, BigQuery, Trino).", [DS]),
            ("list_sql_tables", "List tables of a database.", [DS, "database:string:Database!"]),
            ("describe_sql_table", "Columns and types of a table.", [DS, "database:string:Database!", "table:string:Table!"]),
            ("query_sql", "Run a SQL query against a SQL datasource and return rows.", [DS, "sql:string:The query!", LIM] + TR, True)],
    "cloudwatch": [(n, d, [DS, "region:string:AWS region"] + extra) for n, d, extra in [
        ("list_cloudwatch_namespaces", "List CloudWatch namespaces.", []),
        ("list_cloudwatch_metrics", "List metrics of a namespace.", ["namespace:string:Namespace!"]),
        ("list_cloudwatch_dimensions", "List dimension keys of a metric.", ["namespace:string:Namespace!", "metric:string:Metric!"]),
        ("list_cloudwatch_dimension_values", "List values of a dimension.", ["namespace:string:Namespace!", "metric:string:Metric!", "dimension:string:Dimension!"]),
        ("query_cloudwatch", "Query CloudWatch metrics.", ["namespace:string:Namespace!", "metric:string:Metric!", "statistic:string:Average, Sum ...", "dimensions:object:Dimensions"] + TR),
        ("list_cloudwatch_log_groups", "List CloudWatch log groups.", ["prefix:string:Name prefix"]),
        ("list_cloudwatch_log_group_fields", "Fields discovered in a log group.", ["logGroup:string:Log group!"]),
        ("query_cloudwatch_logs", "Run a CloudWatch Logs Insights query.", ["logGroups:array:Log groups!", "query:string:Insights query!"] + TR)]],
    "cloudlogging": [(n, d, [DS] + extra) for n, d, extra in [
        ("list_cloud_logging_projects", "List Google Cloud projects with logs.", []),
        ("list_cloud_logging_buckets", "List log buckets of a project.", ["project:string:Project!"]),
        ("list_cloud_logging_views", "List views of a bucket.", ["project:string:Project!", "bucket:string:Bucket!"]),
        ("query_cloud_logging", "Query Google Cloud Logging.", ["project:string:Project!", "filter:string:Logging filter!", LIM] + TR)]],
    "graphite": [("query_graphite", "Render Graphite targets as time series.", [DS, "target:string:Graphite target!"] + TR),
                 ("list_graphite_metrics", "Find Graphite metric paths.", [DS, "query:string:Path pattern!"]),
                 ("list_graphite_tags", "List Graphite tags.", [DS, "prefix:string:Prefix"]),
                 ("list_graphite_tag_values", "List values of a Graphite tag.", [DS, "tag:string:Tag!"])],
    "elasticsearch": [("query_elasticsearch", "Run a Lucene or Elasticsearch Query DSL query against an Elasticsearch or OpenSearch datasource.", [DS, "query:string:The query!", "index:string:Index pattern", LIM] + TR),
                      ("list_elasticsearch_indices", "List indices with document counts and size.", [DS, "pattern:string:Index pattern"])],
    "quickwit": [("query_quickwit", "Run a query against a Quickwit datasource.", [DS, "query:string:The query!", LIM] + TR)],
    "agento11y": [(f"agento11y_manage_{k}", f"Manage AI agent observability {k.replace('_', ' ')}: list, get, create, update.", ["operation:string:list, get, create, update!", "id:string:Item ID", "payload:object:Item"]) for k in
                  ["conversations", "generations", "agents", "evaluators", "eval_rules", "eval_collections", "experiments", "test_suites"]],
    "assistant": [("ask_assistant", "Ask Grafana Assistant a question about the Grafana instance; it can run queries and look at dashboards.", ["question:string:The question!", "context:object:Dashboard or datasource context"])],
    "xray": [("xray_get_trace_summaries", "AWS X-Ray trace summaries for a filter expression.", [DS, "filter:string:Filter expression", "region:string:Region"] + TR),
             ("xray_get_trace", "One AWS X-Ray trace.", [DS, "traceId:string:Trace ID!"]),
             ("xray_get_service_graph", "The AWS X-Ray service graph.", [DS, "region:string:Region"] + TR)],
    "azuremonitor": [("query_azure_monitor_metrics", "Query Azure Monitor metrics of a resource.", [DS, "resourceUri:string:Resource!", "metric:string:Metric!", "aggregation:string:Average, Total ..."] + TR),
                     ("query_azure_monitor_logs", "Run a KQL query against Log Analytics.", [DS, "workspace:string:Workspace!", "query:string:KQL!"] + TR),
                     ("list_azure_resources", "List Azure resources of a subscription.", [DS, "subscription:string:Subscription!", "type:string:Resource type"])],
    "errortracking": [("list_error_groups", "List frontend / backend error groups with counts and first / last seen.", ["app:string:Application", LIM] + TR),
                      ("get_error_group", "One error group with stack trace and affected sessions.", ["id:string:Error group ID!"]),
                      ("update_error_group", "Mark an error group resolved or ignored.", ["id:string:Error group ID!", "status:string:resolved or ignored!"], True)],
    "dbo11y": [("list_database_instances", "Databases monitored by Database Observability.", []),
               ("get_top_queries", "Top queries of a database by time, calls or rows.", ["instance:string:Instance!", "orderBy:string:time, calls or rows", LIM] + TR),
               ("explain_query", "The plan of a captured query.", ["instance:string:Instance!", "queryId:string:Query ID!"])],
    "notebooks": [("list_notebooks", "List investigation notebooks.", [LIM]),
                  ("get_notebook", "One notebook with its cells.", ["uid:string:Notebook UID!"]),
                  ("create_notebook", "Create a notebook from a title and cells.", ["title:string:Title!", "cells:array:Cells"], True)],
    "dsquery": [("query_datasource", "Run a query against any datasource through Grafana's /api/ds/query and return the data frames.", [DS, "query:object:The datasource-specific query model!"] + TR)],
}


def schema_of(args):
    props, req = {}, []
    for a in args:
        n, t, d = a.split(":", 2)
        if d.endswith("!"):
            d = d[:-1]
            req.append(n)
        p = {"type": t, "description": d}
        if t == "array":
            p["items"] = {"type": "object"} if "matchers" in n.lower() or n in ("operations", "labelSelectors", "cells") else {"type": "string"}
        props[n] = p
    return {"type": "object", "properties": props, "required": req}


def _labels(expr):
    return dict(re.findall(r'(\w+)\s*=~?\s*"([^"]*)"', expr or ""))


def query_prometheus(a):
    lab = _labels(a.get("expr"))
    cluster, vol = lab.get("cluster") or lab.get("instance"), lab.get("volume")
    if not (cluster and vol):
        return {"status": "success", "data": {"resultType": "matrix", "result": []}}
    metric = (re.match(r"\s*(\w+)", a["expr"]) or [None, "netapp_volume_used_percent"])[1]
    return {"status": "success", "data": {"resultType": "matrix", "result": [
        {"metric": {"__name__": metric, "cluster": cluster, "volume": vol, "svm": f"svm_{cluster}_{vol.split('_')[1]}",
                    "job": "harvest", "instance": f"harvest-{cluster}:12990"},
         "values": D.grafana_series(cluster, vol)}]}}


def rules_read(a):
    rs = D.grafana_rules()
    if a.get("operation") == "get":
        return next((r for r in rs if r["uid"] == a.get("uid")), {"error": "no such rule"})
    return [r for r in rs if (not a.get("folder") or r["folderTitle"] == a["folder"]) and (not a.get("state") or r["state"] == a["state"])]


HANDLERS = {
    "query_prometheus": query_prometheus,
    "alerting_rules_read": rules_read,
    "list_datasources": lambda a: [{"id": i + 1, "uid": u, "name": n, "type": t, "isDefault": i == 0} for i, (u, n, t) in enumerate(
        [("prom-storage", "Prometheus Storage (Harvest)", "prometheus"), ("prom-k8s", "Prometheus K8s", "prometheus"),
         ("loki-syslog", "Loki syslog", "loki"), ("tempo", "Tempo", "tempo"), ("am", "Alertmanager", "alertmanager")])
        if not a.get("type") or t == a["type"]],
}


def canned(name):
    return lambda a: {"tool": name, "args": a, "items": [{"id": f"{name}-{i}", "name": f"{name} item {i}"} for i in range(3)]}


def all_tools():
    """{category: {tool: (description, schema, write)}}"""
    out = {}
    for cat, ts in CATS.items():
        out[cat] = {}
        for t in ts:
            name, desc, args = t[:3]
            out[cat][name] = (desc, schema_of(args), len(t) > 3 and t[3])
    return out


def selected(argv):
    """The tools mcp-grafana's flags leave on."""
    cats = all_tools()
    on = list(cats)
    write = True
    it = iter(argv)
    for x in it:
        k, _, v = x.partition("=")
        if k == "--enabled-tools":
            on = [c.strip() for c in (v or next(it, "")).split(",") if c.strip()]
        elif k == "--disable-write":
            write = False
        elif k.startswith("--disable-"):
            on = [c for c in on if c != k[10:]]
    return {n: t for c in on for n, t in cats.get(c, {}).items() if write or not t[2]}


if __name__ == "__main__":
    tools = selected(sys.argv[1:])
    serve("grafana", {n: (d, s, HANDLERS.get(n) or canned(n)) for n, (d, s, _) in tools.items()},
          instructions="Grafana: dashboards, Prometheus / Loki queries, alert rules, OnCall, incidents.")
