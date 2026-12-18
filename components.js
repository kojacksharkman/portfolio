// Explanations of the confirmed stack. Model blocks are illustrative groupings.
globalThis.PORTFOLIO_COMPONENTS = {
  geodispatch: [
    {
      id: "terrain",
      name: "Geographic context",
      what: "The geographic layer of the wider disaster-response platform.",
      how: "Geographic data and PostGIS support a map-based view of incidents and affected areas.",
      why: "Operators need location context to understand alerts and prioritize emergency responses.",
      scope: "Team application context; my role focused on its infrastructure.",
    },
    {
      id: "metrics",
      name: "Prometheus & Grafana",
      what: "Metrics collection, exporters and monitoring dashboards.",
      how: "System and PostgreSQL exporters expose measurements. Prometheus collects them, while Grafana presents dashboards and alert rules support operational monitoring.",
      why: "Makes application and infrastructure health visible when troubleshooting incidents.",
      scope:
        "My contribution: metrics collection, exporters, dashboards and alert rules.",
    },
    {
      id: "logs",
      name: "Elastic log pipeline",
      what: "Centralized service-log collection and search.",
      how: "Filebeat collects logs, Logstash processes them, Elasticsearch stores and indexes them, and Kibana provides a searchable view.",
      why: "Related events can be investigated across services from a central place.",
      scope:
        "My contribution: integrated the Filebeat, Logstash, Elasticsearch and Kibana pipeline.",
    },
    {
      id: "health",
      name: "Health & HTTPS",
      what: "Service health/readiness checks and secure gateway routing.",
      how: "Liveness and readiness endpoints report operational state and dependencies. Docker Compose health checks and Nginx HTTPS routing integrate services into the deployment.",
      why: "Helps distinguish a running process from a service ready to handle requests.",
      scope:
        "My contribution: health instrumentation and deployment/HTTPS integration.",
    },
    {
      id: "coordination",
      name: "Response coordination",
      what: "The wider platform’s alert-to-operator workflow.",
      how: "Sensor alerts are combined with geographic context and AI-assisted triage for an operator to review.",
      why: "Turns individual alerts into information that supports coordinated emergency workflows.",
      scope:
        "Team application context; this block is not a claim that I implemented the full coordination workflow.",
    },
    {
      id: "recovery",
      name: "PostgreSQL recovery",
      what: "Database backup and restoration automation.",
      how: "Backup scripts, scheduling, retention and backup-status reporting support a repeatable restoration workflow.",
      why: "Recovery needs to be a defined operational process, alongside normal deployment and monitoring.",
      scope:
        "My contribution: automated PostgreSQL backups, retention and restoration workflows.",
    },
  ],
  webserv: [
    {
      id: "parser",
      name: "Incremental parser",
      what: "The translator from raw network bytes to a structured HttpRequest.",
      how: "Accumulates incoming chunks and parses methods, headers, Content-Length bodies and chunked transfer-encoded bodies incrementally.",
      why: "A request can arrive over multiple reads; parsing must preserve progress until the necessary bytes are available.",
      scope: "My contribution: built the incremental request parser.",
    },
    {
      id: "validator",
      name: "Request validation",
      what: "Syntax and payload-size checks in the parsing lifecycle.",
      how: "Detects malformed input and oversized payloads early and triggers appropriate 4xx errors.",
      why: "Invalid input should be rejected before it reaches normal server processing.",
      scope: "My contribution: strict request syntax and payload validation.",
    },
    {
      id: "serializer",
      name: "Response serializer",
      what: "The translator from server results to HTTP/1.1 response packets.",
      how: "Adds status codes, headers, MIME types, Content-Length and fallback error pages to static-file, deletion and error results.",
      why: "The client needs a well-formed response with enough information to interpret its body.",
      scope:
        "My contribution: built the HttpResponse serializer, ready for socket transmission.",
    },
    {
      id: "input",
      name: "TCP input",
      what: "The wider server’s client-connection and input boundary.",
      how: "TCP/IP sockets and non-blocking I/O multiplexing let the server receive data from concurrent clients.",
      why: "The transport layer feeds byte chunks into the HTTP parsing pipeline.",
      scope:
        "Team server capability; my work begins with translating the incoming bytes.",
    },
    {
      id: "output",
      name: "HTTP output",
      what: "The serialized-response handoff to the socket layer.",
      how: "A completed HTTP packet is passed onward for transmission to its client.",
      why: "Separates protocol formatting from the mechanics of network transmission.",
      scope:
        "My contribution: prepared valid response packets; socket handling is part of the wider server.",
    },
  ],
  "ft-irc": [
    {
      id: "bot",
      name: "Bot module",
      what: "The C++98 Bot class integrated into the IRC server.",
      how: "Uses Orthodox Canonical Form and parses sender, target, public/private context, command and arguments to route bot requests.",
      why: "Keeps automated behavior organized as a dedicated module.",
      scope:
        "My contribution: designed and implemented the Bot module and command routing.",
    },
    {
      id: "public",
      name: "Channel messages",
      what: "The bot’s public-channel interaction.",
      how: "Commands such as !help, !time and recommendation queries are routed and formatted for replies using PRIVMSG.",
      why: "Users can interact with the bot in a shared IRC channel.",
      scope: "My contribution: bot command handling and clean public replies.",
    },
    {
      id: "private",
      name: "Direct messages",
      what: "The bot’s private-message interaction.",
      how: "The parsed target and public/private context determine where the formatted PRIVMSG reply goes.",
      why: "The same bot should respond cleanly to a direct conversation as well as a channel.",
      scope: "My contribution: private/direct reply formatting and routing.",
    },
    {
      id: "commands",
      name: "Command routing",
      what: "The dispatch path for supported bot commands.",
      how: "Parses a network message into its command and arguments, then routes !help, !time or a media recommendation query.",
      why: "Each recognized request needs to reach its corresponding bot behavior.",
      scope: "My contribution: packet parsing and command routing.",
    },
    {
      id: "store",
      name: "Recommendation store",
      what: "An in-memory genre-indexed recommendation database.",
      how: "std::map containers organize songs, movies, shows and books by genre, for the bot to retrieve and format.",
      why: "Provides structured recommendations without adding a separate database service to this module.",
      scope:
        "My contribution: built the recommendation store and response formatting.",
    },
  ],
  inception: [
    {
      id: "nginx",
      name: "NGINX / TLS",
      what: "The web-facing reverse proxy and TLS service.",
      how: "NGINX handles HTTPS routing into the WordPress/PHP-FPM application stack.",
      why: "Provides a defined secure entry point to the containerized web application.",
      scope:
        "My contribution: configured and deployed NGINX and its TLS integration.",
    },
    {
      id: "wordpress",
      name: "WordPress / PHP-FPM",
      what: "The application service of the infrastructure.",
      how: "WordPress runs with PHP-FPM and communicates with MariaDB over the isolated container network.",
      why: "Separates application execution from the gateway and database services.",
      scope:
        "My contribution: built and integrated the application container configuration.",
    },
    {
      id: "mariadb",
      name: "MariaDB",
      what: "The application’s database service.",
      how: "Runs in its own container, with persistent database storage and service-to-service connectivity.",
      why: "Keeps database responsibilities and durable data separate from web-service container lifecycles.",
      scope:
        "My contribution: database service configuration, networking and persistence.",
    },
    {
      id: "adminer",
      name: "Adminer",
      what: "The database administration tool included in the deployment.",
      how: "Configured alongside the database and application services on the dedicated network.",
      why: "Provides database administration tooling within the complete stack.",
      scope: "My contribution: deployed and configured Adminer.",
    },
    {
      id: "portainer",
      name: "Portainer",
      what: "The container-management service included in the deployment.",
      how: "Configured as part of the complete Docker-based infrastructure alongside its other services.",
      why: "Adds management tooling for the deployed container stack.",
      scope: "My contribution: deployed and configured Portainer.",
    },
    {
      id: "volumes",
      name: "Persistent storage",
      what: "Database and web data held in volumes and bind mounts.",
      how: "Storage configuration allows service data to persist across container lifecycle operations.",
      why: "Replacing or restarting containers should not mean losing their persistent application data.",
      scope:
        "My contribution: configured and managed persistent database and web storage.",
    },
    {
      id: "network",
      name: "Isolated network",
      what: "The custom Docker bridge connecting the services.",
      how: "Docker Compose connects the web, application, database and management containers over the dedicated virtual network.",
      why: "Defines service-to-service connectivity within the infrastructure.",
      scope:
        "My contribution: configured the network and service communication.",
    },
  ],
};
