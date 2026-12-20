// Confirmed portfolio content. Diagrams are simplified illustrations, not live systems.
globalThis.PORTFOLIO_PROJECTS = [
  {
    slug: "geodispatch",
    technicalRole: "DevOps & Observability Engineer",
    name: "GeoDispatch",
    role: "As the team’s DevOps and observability engineer, I needed to make failures easy to trace and the database safe to restore.",
    overview:
      "GeoDispatch is an app for emergency teams. It maps disaster alerts and uses AI to suggest where help is needed first.",
    context:
      "For example, if sensors report flooding in two places, the team can compare both alerts on one map. People make the final call on where to send help.",
    chapters: [
      {
        title: "An alert arrives",
        text: "When a sensor reports a possible emergency, GeoDispatch shows its location on a map.",
        path: [0, 1, 2],
      },
      {
        title: "Choosing where to respond",
        text: "AI suggests which alerts look most urgent. The team reviews the reports and chooses where to send help.",
        path: [0, 1, 2],
      },
      {
        title: "Spotting slowdowns",
        text: "I built charts that show how the app, its computers and its database are performing. Alerts tell the team when to investigate.",
        path: [1, 3, 4, 5],
      },
      {
        title: "Tracing an error",
        text: "I brought the records from each part of the app into one search tool so the team could follow an error across the system.",
        path: [1, 6, 7, 8, 9],
      },
      {
        title: "Recovering data",
        text: "I scheduled regular backups and built a tool to restore a saved copy of the database.",
        path: [1, 10, 11],
      },
      {
        title: "Checking the app at startup",
        text: "I added checks for which parts are ready to use and set up encrypted connections for the people using the app.",
        path: [12, 13, 14],
      },
    ],
    contributions: [
      "Connected Prometheus to the app, servers and database. Grafana dashboards and alerts help the team spot slowdowns.",
      "Centralized logs with Filebeat, Logstash, Elasticsearch and Kibana so the team can trace one error across services.",
      "Scheduled PostgreSQL backups and automated restores. A SQL query counts the tables after a restore.",
      "Added health and readiness checks in Docker Compose and set up HTTPS routing through Nginx.",
      "Wrote Python checks and used GitHub Actions to test the services together on code changes.",
    ],
    technologies: [
      [
        "Tools I used",
        "Docker, Docker Compose, Prometheus, Grafana, Node Exporter, PostgreSQL Exporter, Filebeat, Logstash, Elasticsearch, Kibana, Nginx, TLS, PostgreSQL recovery, Bash, Python, SQL, Makefile, Git, GitHub Actions, Go health endpoints",
      ],
      [
        "Other tools used by the team",
        "Go, Python/FastAPI, Ollama, SolidJS, Leaflet, PostgreSQL, PostGIS",
      ],
    ],
    nodes: [
      "Sensor alert",
      "Live map",
      "Team response",
      "Measurements",
      "Collection",
      "Charts",
      "Event records",
      "Sorting",
      "Search",
      "Results",
      "Database",
      "Backups",
      "Start the app",
      "Check each service",
      "Ready for visitors",
    ],
  },
  {
    slug: "webserv",
    technicalRole:
      "Protocol Translator, Request Validator & Response Serializer",
    name: "Webserv",
    role: "I built the parts that read requests, check them and put together replies.",
    overview:
      "Webserv is a web server. When you click a link, it finds the page and sends it to your browser.",
    context:
      "Three of us built Webserv at 1337 (42 Network). Non-blocking sockets let the server handle other visitors while it waits for a slow connection.",
    chapters: [
      {
        title: "Opening a link",
        text: "Your browser asks the server for a page. The server reads the request, finds the result and sends a reply.",
        path: [0, 1, 2, 3, 4, 5],
      },
      {
        title: "Reading the request",
        text: "A message can arrive in pieces. My code remembers the parts it has already read and combines them into one request.",
        path: [0, 1],
      },
      {
        title: "Checking the details",
        text: "My code checks the format and size as the request arrives. If an upload is too large, the server can reject it early.",
        path: [1, 2, 3],
      },
      {
        title: "Preparing the reply",
        text: "I added details that tell the browser whether the request worked, what kind of file it received and how large it is.",
        path: [3, 4, 5],
      },
      {
        title: "Serving several people",
        text: "The server can switch between connections while it waits for more information from a visitor.",
        path: [0, 1, 2, 3, 4, 5],
      },
    ],
    contributions: [
      "Built a parser that reads incoming bytes in stages, including bodies sent in chunks or with a fixed length.",
      "Checked for mistakes and rejected files over the size limit.",
      "Prepared replies for file requests, deletions and errors, including a default error page.",
    ],
    technologies: [
      ["Language", "C++98, 42 Norm compliant"],
      [
        "Networking and protocol",
        "TCP/IP sockets, non-blocking I/O multiplexing, HTTP/1.1, HttpRequest, HttpResponse, Content-Length, chunked transfer encoding, MIME types",
      ],
      ["Development and testing", "Linux/macOS, make, Git, curl, browsers"],
    ],
    nodes: ["Browser", "Request", "Checks", "Result", "Reply", "Browser"],
  },
  {
    slug: "ft-irc",
    technicalRole: "IRC Bot Module Developer",
    name: "ft_irc",
    role: "I built the chat assistant and its recommendation features.",
    overview:
      "ft_irc is a chat server for group and private conversations. Its built-in bot can suggest a song, film, show or book.",
    context:
      "Three of us built this server at 1337 (42 Network). Ask for a comedy in a group chat and the whole group sees the suggestion. Ask privately and only you see the reply.",
    chapters: [
      {
        title: "Asking the bot",
        text: "Someone can ask the bot a question in a shared room or a private chat.",
        path: [0, 1, 2, 5, 6],
      },
      {
        title: "Understanding a message",
        text: "The bot reads who sent the message, where it came from and which command the person typed.",
        path: [0, 1, 2],
      },
      {
        title: "Getting help",
        text: "The command !help lists the available commands. The command !time returns the time.",
        path: [0, 1, 2, 3],
      },
      {
        title: "Finding a suggestion",
        text: "The bot looks through its collection by category and genre to find a suggestion.",
        path: [1, 2, 4, 5],
      },
      {
        title: "Sending the answer",
        text: "A request in a room gets a reply everyone there can read. A private request gets a direct reply.",
        path: [4, 5, 6],
      },
    ],
    contributions: [
      "Built the bot and connected it to the chat server.",
      "Added commands for help, the time and recommendations.",
      "Organized songs, films, shows and books by genre.",
      "Used IRC’s PRIVMSG command to send replies to the right channel or person.",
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
      "Message",
      "Bot",
      "Choose action",
      "Help or time",
      "Collection",
      "Reply",
      "Group or private chat",
    ],
  },
  {
    slug: "inception",
    technicalRole: "Solo Infrastructure Architect & Administrator",
    name: "Inception",
    role: "I built the setup that runs the website and keeps its content in place.",
    overview:
      "Inception is a way to host a WordPress website. It keeps posts and photos safe when the software changes.",
    context:
      "I built Inception as a solo project at 1337 (42 Network). Each part runs in its own space, called a container, so I can manage it separately.",
    chapters: [
      {
        title: "Opening the site",
        text: "A web server receives the request, WordPress builds the page and a database supplies the content.",
        path: [0, 1, 2, 3],
      },
      {
        title: "Connecting the parts",
        text: "A private network lets the different parts of the site exchange information.",
        path: [1, 2, 3],
      },
      {
        title: "Loading a post",
        text: "The web server handles the encrypted browser connection. WordPress gets the post from the database and puts the page together.",
        path: [0, 1, 2, 3],
      },
      {
        title: "Keeping changes",
        text: "Site files and database records live in separate storage, so a new copy of the software can use the existing content.",
        path: [2, 3, 6],
      },
      {
        title: "Looking after the site",
        text: "I use one tool to inspect saved records and another to see which parts of the site are running.",
        path: [4, 3, 5],
      },
    ],
    contributions: [
      "Set up the website, database and management tools from scratch.",
      "Connected them through a private network.",
      "Stored WordPress files and MariaDB records in persistent volumes so replacing containers keeps posts and uploads intact.",
      "Automated how the different parts start and stop.",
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
      "Web server",
      "WordPress",
      "Database",
      "Database viewer",
      "Control panel",
      "Saved files",
    ],
  },
];
