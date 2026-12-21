// Confirmed portfolio content. Diagrams are simplified illustrations, not live systems.
globalThis.PORTFOLIO_PROJECTS = [
  {
    slug: "geodispatch",
    technicalRole: "DevOps & Observability Engineer",
    name: "GeoDispatch",
    role: "As the DevOps and observability engineer, I focused on two questions. If an alert never reaches the dashboard, where did it stop? If the database fails, how do we recover?",
    overview:
      "GeoDispatch is an earthquake response prototype. It maps devices in danger zones and helps operators review AI recommendations and coordinate rescues.",
    context:
      "After an earthquake, operators need to know which areas are at risk and who is already responding. When maps, alerts and assignments live in separate tools, two responders can pick up the same task while another goes unnoticed.",
    caseStudy: {
      solution:
        "Our four-person team built GeoDispatch as part of the 42 curriculum. In one live dashboard, operators can see which devices fall inside a danger zone, review suggested evacuation messages and track rescue tasks from assignment to resolution.",
      outcome:
        "We built a prototype that runs locally. A team can walk through an earthquake response from the first alert to a resolved rescue task, then review the recorded decisions.",
      limitations:
        "The prototype covers earthquakes only. The SMS gateway simulates delivery, and the local AI model can be slow on a CPU. Its effectiveness in a real emergency remains unproven. Future versions could support other types of emergencies.",
      decisions: [
        "PostGIS calculates danger zones and finds devices inside them. MapLibre displays the results.",
        "WebSockets push incident updates and recorded decisions to the dashboard without a page refresh.",
        "Database locks prevent two operators from claiming the same task at once. Each operator’s role determines which actions they can take.",
        "Operators can switch between English, French and Arabic. The Arabic interface uses a right-to-left layout.",
      ],
    },
    chapters: [
      {
        title: "Find devices at risk",
        text: "When GeoDispatch receives an earthquake alert, it calculates the danger zone and checks which device locations fall within its boundaries.",
        path: [0, 1, 2],
      },
      {
        title: "Review a recommendation",
        text: "A local AI model suggests evacuation messages and rescue actions. If the model fails, predefined rules provide a fallback. Operators review the suggestions and decide how to respond.",
        path: [2, 3, 4],
      },
      {
        title: "Coordinate the rescue",
        text: "The system records decisions and sends updates to the dashboard. An operator claims a task, tracks its progress and marks it resolved so the rest of the team can see what still needs attention.",
        path: [4, 5, 6],
      },
    ],
    contributions: [
      "Configured Prometheus to collect data from the app, servers and database. Built Grafana dashboards and alerts to flag slowdowns.",
      "Brought service logs into one searchable view in Kibana so the team could trace a missing alert across services.",
      "Automated PostgreSQL backups and retention. Added status reports and a SQL check that counts tables after a restore.",
      "Added health and readiness checks to Docker Compose and configured Nginx to serve the dashboard over HTTPS.",
      "Wrote Python checks that run in GitHub Actions to test how the services work together.",
    ],
    technologies: [
      [
        "Tools I used",
        "Docker, Docker Compose, Prometheus, Grafana, Node Exporter, PostgreSQL Exporter, Filebeat, Logstash, Elasticsearch, Kibana, Nginx, TLS, PostgreSQL recovery, Bash, Python, SQL, Makefile, Git, GitHub Actions, Go health endpoints",
      ],
      [
        "Other tools used by the team",
        "Go, Python/FastAPI, SolidJS, PostgreSQL/PostGIS, MapLibre, Ollama, WebSockets",
      ],
    ],
    nodes: [
      "Earthquake alert",
      "Danger zone",
      "Affected devices",
      "Suggested actions",
      "Recorded decision",
      "Claimed task",
      "Resolved task",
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
