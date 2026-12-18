// Confirmed portfolio content. Diagrams are simplified illustrations, not live systems.
globalThis.PORTFOLIO_PROJECTS = [
  {
    slug: "geodispatch",
    name: "GeoDispatch",
    role: "DevOps & Observability Engineer",
    overview:
      "A collaborative disaster-response platform that turns sensor alerts into coordinated emergency workflows.",
    context:
      "Team-built application. My work focused on infrastructure, observability and recovery.",
    chapters: [
      {
        title: "GeoDispatch",
        text: "A collaborative disaster-response platform. My role: DevOps & Observability Engineer. Scroll to go inward.",
        path: [0, 1, 2],
      },
      {
        title: "The problem",
        text: "A sensor alert only helps when it reaches the right people and turns into coordinated action.",
        path: [0, 1, 2],
      },
      {
        title: "Watching",
        text: "Configured Prometheus metrics collection, system and PostgreSQL exporters, Grafana dashboards and alert rules.",
        path: [1, 3, 4, 5],
      },
      {
        title: "Listening",
        text: "Integrated Filebeat, Logstash, Elasticsearch and Kibana for centralized log collection and analysis.",
        path: [1, 6, 7, 8, 9],
      },
      {
        title: "Protecting",
        text: "Automated PostgreSQL backups and restoration with scheduling, retention and backup status reporting.",
        path: [1, 10, 11],
      },
      {
        title: "Launching",
        text: "Integrated service health and readiness checks, Docker Compose deployment and Nginx HTTPS routing.",
        path: [0, 1, 2],
      },
    ],
    contributions: [
      "Application and infrastructure monitoring.",
      "Centralized log collection and analysis.",
      "Database backup, retention and restoration automation.",
      "Service health checks and HTTPS deployment integration.",
    ],
    technologies: [
      [
        "My infrastructure work",
        "Docker, Docker Compose, Prometheus, Grafana, Node Exporter, PostgreSQL Exporter, Filebeat, Logstash, Elasticsearch, Kibana, Nginx, TLS, PostgreSQL recovery, Bash, Python, Makefile, Git, GitHub Actions, Go health endpoints",
      ],
      [
        "Wider team stack",
        "Go, Python/FastAPI, Ollama, SolidJS, Leaflet, PostgreSQL, PostGIS",
      ],
    ],
    nodes: [
      "Sensor alert",
      "GeoDispatch",
      "Response",
      "Exporters",
      "Prometheus",
      "Grafana",
      "Filebeat",
      "Logstash",
      "Elasticsearch",
      "Kibana",
      "PostgreSQL",
      "Backups",
    ],
  },
  {
    slug: "webserv",
    name: "Webserv",
    role: "Protocol Translator, Request Validator & Response Serializer",
    overview:
      "A custom HTTP/1.1 server built from scratch in C++98, handling concurrent connections, static files and HTTP requests without external web frameworks.",
    context:
      "A three-person team project at 1337. My contribution covered the request parser, protocol validation and response serializer.",
    chapters: [
      {
        title: "Webserv",
        text: "An HTTP/1.1 web server built from scratch in C++98 by a three-person team at 1337. My work translates raw network bytes into validated requests and valid responses.",
        path: [0, 1, 2, 3, 4, 5],
      },
      {
        title: "Bytes become requests",
        text: "Built incremental parsing that reads incoming raw byte chunks and constructs structured HttpRequest objects. It supports HTTP methods, headers, fixed-length Content-Length bodies and chunked transfer encoding.",
        path: [0, 1],
      },
      {
        title: "Validate before processing",
        text: "Implemented strict syntax and payload-size checks during parsing. Malformed requests and oversized payloads are caught early and trigger appropriate 4xx error responses.",
        path: [1, 2, 3],
      },
      {
        title: "Responses become bytes",
        text: "Built the HttpResponse serializer for static file reads, resource deletions and error states: status codes, headers, MIME-type mappings, Content-Length and fallback error pages, ready for socket transmission.",
        path: [3, 4, 5],
      },
      {
        title: "Inside the team’s server",
        text: "The wider server uses TCP/IP sockets and non-blocking I/O multiplexing for concurrent clients. Development and testing used Linux/macOS, make, Git, curl and browsers.",
        path: [0, 1, 2, 3, 4, 5],
      },
    ],
    contributions: [
      "Incrementally parsed methods, headers, Content-Length and chunked request bodies into HttpRequest objects.",
      "Validated request syntax and payload sizes and produced appropriate 4xx errors.",
      "Serialized server results into HTTP/1.1 packets with status codes, MIME types, headers, Content-Length and fallback error pages.",
    ],
    technologies: [
      ["Language", "C++98, 42 Norm compliant"],
      [
        "Networking and protocol",
        "TCP/IP sockets, non-blocking I/O multiplexing, HTTP/1.1 request/response lifecycle, Content-Length, chunked transfer encoding, MIME types",
      ],
      ["Development and testing", "Linux/macOS, make, Git, curl, browsers"],
    ],
    nodes: [
      "TCP bytes",
      "HttpRequest",
      "Validation",
      "Server output",
      "HttpResponse",
      "Socket",
    ],
  },
  {
    slug: "ft-irc",
    name: "ft_irc",
    role: "IRC Bot Module Developer",
    overview:
      "A multi-client IRC server implemented in strict C++98, with standard IRC client connections, channel messaging, private direct messaging and an integrated automated bot.",
    context:
      "My contribution was the integrated Bot module, its packet parsing, command routing and in-memory recommendations.",
    chapters: [
      {
        title: "ft_irc",
        text: "A multi-client IRC server in strict C++98 following the 42 Norm. The wider server supports channels and private messages; my contribution was its integrated automated bot.",
        path: [0, 1, 2, 5, 6],
      },
      {
        title: "A C++98 Bot module",
        text: "Designed and implemented the Bot class using Orthodox Canonical Form, with std::string, std::map and STL containers.",
        path: [0, 1, 2],
      },
      {
        title: "Packets become commands",
        text: "Parsed incoming packets in the form “sender_nick target_space public/private command arguments” and routed !help, !time and media recommendation queries.",
        path: [0, 1, 2, 3],
      },
      {
        title: "Recommendations in memory",
        text: "Structured an internal std::map recommendation store indexed by genre across four categories: songs, movies, shows and books.",
        path: [1, 2, 4, 5],
      },
      {
        title: "Reply in the right place",
        text: "Formatted clean PRIVMSG responses for both public channels and private direct messages. Development and testing used Linux, make, Git, IRC clients and nc (netcat).",
        path: [4, 5, 6],
      },
    ],
    contributions: [
      "Designed the Bot module in strict C++98 using Orthodox Canonical Form.",
      "Parsed message packets and routed !help, !time and media recommendation commands.",
      "Stored genre-indexed recommendations for songs, movies, shows and books using std::map.",
      "Formatted bot replies through PRIVMSG for channel and direct-message targets.",
    ],
    technologies: [
      [
        "Language and design",
        "C++98, Orthodox Canonical Form, 42 Norm compliant",
      ],
      ["Data structures", "std::map, std::string, STL containers"],
      [
        "Networking",
        "TCP sockets, IRC packet framing, PRIVMSG, channel and direct routing",
      ],
      ["Development and testing", "Linux, make, Git, IRC clients, nc (netcat)"],
    ],
    nodes: [
      "IRC packet",
      "Bot",
      "Command route",
      "!help / !time",
      "Genre store",
      "PRIVMSG",
      "Channel / Direct",
    ],
  },
  {
    slug: "inception",
    name: "Inception",
    role: "Solo Infrastructure Architect & Administrator",
    overview:
      "A multi-container infrastructure deployment built from custom Dockerfiles and Docker Compose, isolating web, application, database and management services on a dedicated virtual network.",
    context:
      "Solo infrastructure project: configured and administered the full stack, its network, persistent storage and container lifecycle.",
    chapters: [
      {
        title: "Inception",
        text: "A containerized multi-service infrastructure built and administered solo using custom Dockerfiles and Docker Compose.",
        path: [0, 1, 2, 3],
      },
      {
        title: "An isolated service network",
        text: "Configured NGINX, WordPress with PHP-FPM, MariaDB, Adminer and Portainer, connected through an isolated custom Docker bridge network.",
        path: [1, 2, 3],
      },
      {
        title: "Web, application, database",
        text: "Integrated NGINX reverse proxy and TLS routing with WordPress/PHP-FPM and MariaDB. Services are built from custom Dockerfiles on a Linux Debian/Ubuntu virtual machine.",
        path: [0, 1, 2, 3],
      },
      {
        title: "Persistence and operations",
        text: "Managed service-to-service communication, container lifecycle automation and persistent database and web storage using volumes and bind mounts, with make supporting operations.",
        path: [2, 3, 6],
      },
      {
        title: "Administration in the stack",
        text: "Deployed and configured Adminer and Portainer alongside the web and database services as part of the complete infrastructure.",
        path: [4, 3, 5],
      },
    ],
    contributions: [
      "Configured and deployed the full multi-container stack from custom Dockerfiles and Docker Compose.",
      "Connected services over an isolated custom bridge network.",
      "Configured persistent database and web storage across volumes and bind mounts.",
      "Managed container lifecycle automation and service-to-service communication.",
    ],
    technologies: [
      ["Containers", "Docker, Docker Compose, custom Dockerfiles"],
      [
        "Web and application",
        "NGINX reverse proxy and TLS, WordPress, PHP-FPM",
      ],
      ["Database and administration", "MariaDB, Adminer, Portainer"],
      [
        "Environment and operations",
        "Linux Debian/Ubuntu VM, custom bridge networking, persistent volumes, bind mounts, make",
      ],
    ],
    nodes: [
      "Browser",
      "NGINX / TLS",
      "WordPress / PHP-FPM",
      "MariaDB",
      "Adminer",
      "Portainer",
      "Persistent storage",
    ],
  },
];
