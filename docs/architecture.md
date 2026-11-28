```mermaid
flowchart LR
    subgraph home["Home"]
        meters["SwitchBot thermometers"]
        collector["Collector"]
        meters -->|"Broadcast Bluetooth LE advertisements"| collector
    end

    subgraph supabase["Supabase"]
        db[("PostgreSQL")]
    end

    subgraph render["Render"]
        api["Node.js API"]
    end

    subgraph pages["GitHub Pages"]
        web["Static web app"]
    end

    subgraph device["User's device"]
        browser["Browser: React dashboard"]
    end

    collector -->|"Stores measurements"| db
    api -->|"Queries measurements"| db
    web -->|"Serves HTML, CSS, and JavaScript"| browser
    browser -->|"Requests latest readings and history over HTTPS"| api
```
