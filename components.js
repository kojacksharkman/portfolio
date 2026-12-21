// The walkthrough, preview list and 3D view all use these descriptions.
globalThis.PORTFOLIO_COMPONENTS = {
  geodispatch: [
    {
      id: "terrain",
      name: "Incident map",
      what: "The map shows the earthquake danger zone and the devices inside it.",
      how: "PostGIS checks each device’s location against the boundaries of the affected area. MapLibre displays the results on the dashboard.",
      why: "An operator can see which devices may need an evacuation warning without checking addresses one by one.",
      scope:
        "My teammates built the map. I helped keep the services behind it running.",
    },
    {
      id: "coordination",
      name: "Response desk",
      what: "Operators review suggested evacuation messages and rescue actions, then claim and track tasks.",
      how: "A local AI model recommends actions. If it fails, the system uses predefined rules. The dashboard shows recorded decisions and task updates as they happen.",
      why: "If two operators try to claim the same rescue task at once, only one claim succeeds. The rest of the team can see who is handling it.",
      scope:
        "My team built this screen. I set up checks to help us spot problems that could interrupt it.",
    },
    {
      id: "metrics",
      name: "Performance charts",
      what: "Charts show how well the app and the computers behind it are working.",
      how: "Prometheus collects measurements from the app, its database and the computers running them. Grafana turns those numbers into charts.",
      why: "If the map starts loading slowly, the team can check whether the database slowed down at the same time.",
      scope: "I set up the measurements, charts and warning alerts.",
    },
    {
      id: "logs",
      name: "Event history",
      what: "The team can search one history of what happened across the app.",
      how: "Each part of the app keeps a record of events and errors. I connected tools that gather these records and make them searchable by time or keyword.",
      why: "If an alert fails to appear, the team can trace its path and look for the point where it stopped.",
      scope:
        "I connected Filebeat, Logstash, Elasticsearch and Kibana to collect and search these records.",
    },
    {
      id: "recovery",
      name: "Data recovery",
      what: "The system regularly saves a copy of the information it needs to recover from data loss.",
      how: "A scheduled task copies the database, reports whether the copy succeeded and removes older copies on a schedule. A separate tool restores a saved copy.",
      why: "After a failure, the team can see which backup is available and recover the data it contains.",
      scope:
        "I wrote the tools that save and restore the PostgreSQL database and report backup results.",
    },
    {
      id: "health",
      name: "Readiness checks",
      what: "Checks tell the team when the app is ready to use.",
      how: "Each service reports whether it is running and whether it can reach the other services it needs. Nginx handles the encrypted connection to the user’s browser.",
      why: "The app may have started while its database is still loading. The checks show the team what is holding things up.",
      scope:
        "I connected the checks to the startup process and set up secure browser connections.",
    },
  ],
  webserv: [
    {
      id: "input",
      name: "Browser connection",
      what: "When you open a link, your browser connects to the server and asks for a page.",
      how: "The server listens to several browsers at once. It reads each message as pieces arrive and can switch to another visitor while it waits.",
      why: "One visitor on a slow connection doesn’t have to hold up everyone else.",
      scope:
        "My teammates handled the connections. My code reads the messages that arrive.",
    },
    {
      id: "parser",
      name: "Reading a request",
      what: "This part figures out what the browser is asking for.",
      how: "It reads the action, the address and any extra details. If a form or file arrives in pieces, it remembers where it stopped and continues with the next piece.",
      why: "The server needs to tell a request for a page from a request to upload a file.",
      scope:
        "I built the reader to handle messages with a known length and messages sent in separate chunks.",
    },
    {
      id: "validator",
      name: "Request checks",
      what: "The server checks whether it can accept the request.",
      how: "As each piece arrives, it checks the message format and the size of any upload. If a check fails, the server sends an error back to the browser.",
      why: "If a file is too large, the server can stop the upload early.",
      scope: "I wrote the checks for message format and size.",
    },
    {
      id: "serializer",
      name: "Building a reply",
      what: "This part packages the result so a browser knows how to display it.",
      how: "It adds a result code, the type of content and its size. If a page is missing, it can send a simple error page instead.",
      why: "The same browser can display a photo, open a page or show a helpful error based on the reply.",
      scope:
        "I built the code that formats replies for file requests, deletions and errors.",
    },
    {
      id: "output",
      name: "Sending the reply",
      what: "The server sends the finished reply back to the browser that asked for it.",
      how: "The part that manages connections takes the message my code prepared and sends it over the visitor’s connection.",
      why: "Even with several people browsing at once, each person gets the page they requested.",
      scope:
        "My code prepares the reply. My teammates built the part that delivers it.",
    },
  ],
  "ft-irc": [
    {
      id: "bot",
      name: "Chat assistant",
      what: "A bot is a program that replies automatically in a conversation.",
      how: "The bot reads who sent the message, where it came from and what the person asked it to do.",
      why: "People can get help or ask for a film suggestion without leaving the chat.",
      scope:
        "I designed and built the bot that works inside the team’s chat server.",
    },
    {
      id: "commands",
      name: "Reading commands",
      what: "The bot uses short commands to work out what someone wants.",
      how: "It reads the first word as an instruction and the rest as details. For example, !time asks for the current time and !help lists the available commands.",
      why: "A person can ask a quick question or give more detail, such as a favorite genre.",
      scope: "I wrote the code that matches each command to the right action.",
    },
    {
      id: "store",
      name: "Recommendations",
      what: "The bot keeps a collection of songs, films, shows and books organized by genre.",
      how: "It looks up the type of recommendation and the genre, then puts a matching title into a chat message.",
      why: "Someone looking for a comedy can get a film suggestion right in the conversation.",
      scope:
        "I organized the collection and wrote the code that turns a match into a reply.",
    },
    {
      id: "public",
      name: "Group chat",
      what: "The bot can reply to everyone in a chat room.",
      how: "When a command comes from a room, the bot sends its answer back to that room.",
      why: "A group choosing a film can see the same suggestion and discuss it together.",
      scope: "I built the part that sends replies to the right room.",
    },
    {
      id: "private",
      name: "Private chat",
      what: "A person can also message the bot directly.",
      how: "When a request comes from a private conversation, the bot sends its answer to the sender’s nickname.",
      why: "Someone can ask for help without posting the question or answer to a group.",
      scope:
        "I made sure replies to direct messages go back to the person who asked.",
    },
  ],
  inception: [
    {
      id: "network",
      name: "Private network",
      what: "The different parts of the website have their own network for talking to each other.",
      how: "Docker runs each part in a separate space called a container. WordPress uses the private network to ask the database for a post.",
      why: "Visitors can read a page without needing direct access to the database behind it.",
      scope:
        "I set up the network and connected the parts that need to exchange information.",
    },
    {
      id: "nginx",
      name: "Secure connection",
      what: "The web server, Nginx, receives requests from visitors.",
      how: "Nginx encrypts the connection to the browser. When a page needs WordPress, Nginx passes the request along and sends the finished page back.",
      why: "Encryption helps keep information such as sign-in details private while it travels.",
      scope:
        "I configured Nginx to handle secure connections and send page requests to WordPress.",
    },
    {
      id: "wordpress",
      name: "Page builder",
      what: "WordPress puts together the page a visitor sees.",
      how: "When someone opens a post, WordPress gets the text from the database and combines it with the site’s design.",
      why: "Authors can edit a post in one place and see the changes on the site.",
      scope:
        "I set up WordPress and connected it to the web server and database.",
    },
    {
      id: "mariadb",
      name: "Site database",
      what: "The site stores posts, account details and settings in a database called MariaDB.",
      how: "WordPress asks MariaDB for the information it needs. When an author edits a post, WordPress saves the changes there.",
      why: "The site can retrieve the same post every time someone visits its address.",
      scope:
        "I configured the database, its connection to WordPress and where it saves its data.",
    },
    {
      id: "volumes",
      name: "Saved files",
      what: "The site keeps its files and records separately from the programs that use them.",
      how: "I gave the website and database dedicated storage. When I replace a program’s container, the new one can use the same saved files.",
      why: "Rebuilding the site’s software doesn’t erase posts or uploaded photos.",
      scope:
        "I set up permanent storage for both the site files and the database.",
    },
    {
      id: "adminer",
      name: "Database viewer",
      what: "Adminer lets me inspect the information behind the site in a browser.",
      how: "It connects to the database and shows the stored information in tables I can browse.",
      why: "If a post is missing from a page, I can check whether the database still contains it.",
      scope: "I installed Adminer and connected it to MariaDB.",
    },
    {
      id: "portainer",
      name: "Control panel",
      what: "Portainer shows which parts of the website are running.",
      how: "Its control panel lists each container and lets me start, stop or restart it.",
      why: "If a page won’t load, I can quickly check which part of the site needs attention.",
      scope:
        "I installed Portainer and configured it to manage the site’s containers.",
    },
  ],
};
