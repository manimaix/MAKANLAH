# Set up the Makanlah database on NetKL

Makanlah can use a MySQL or MariaDB database provisioned in NetKL cPanel. Find the host that runs the Makanlah Node.js API first. If the API runs outside NetKL, confirm the database hostname, TLS settings and permitted API server IPs with NetKL before changing the API settings. A GitHub Pages preview needs a separate Node.js API deployment. [cPanel Remote Database Access](https://docs.cpanel.net/cpanel/databases/remote-database-access/)

## Create the database

1. Open **cPanel → Database Wizard**. Some versions call it **MySQL Database Wizard**.
2. Create a database named `makanlah` and a dedicated user named `makanapp`. Save the generated password in a password manager.
3. Grant that user `CREATE`, `SELECT`, `INSERT` and `UPDATE` on the Makanlah database. Copy the full database and user names shown in cPanel, including the account prefix.

[cPanel Database Wizard](https://docs.cpanel.net/cpanel/databases/database-wizard/) · [NetKL cPanel tutorials](https://netkl.com/cpanel-tutorials)

## Configure the Node.js API

Install the revised backend with `npm ci --omit=dev` from the `backend` folder. Set these values in the API host's environment or its private `backend/.env` file. Keep `APP_ORIGIN` and the upload storage settings configured for the live site.

```dotenv
DATABASE_DRIVER=mysql
DATABASE_URL=mysql://account_makanapp:URL_ENCODED_PASSWORD@localhost:3306/account_makanlah
NODE_ENV=production
DEMO_MODE=false
```

Replace the example names, password and host. Percent encode the password in the URL. Use `localhost` when NetKL confirms the database is local to the API. For a Unix socket supplied by NetKL, set `MYSQL_SOCKET_PATH` to its path. For a remote database, use its actual hostname and set `MYSQL_SSL=true`. Set `MYSQL_SSL_CA_FILE` if NetKL supplies a custom CA certificate. The API verifies the remote server's certificate and hostname when TLS is enabled.

On a fresh deployment, start the API and it will create `makanlah_state` inside the new database. For an existing deployment, restore the records before opening the new database to traffic.

## Move existing records

1. Pause writes to the source API and run `npm run backup` from `backend` with the source settings. Keep the full backup directory, including `state.json` and `uploads`, private and outside the website's public directory. Use a backup from the database that holds the live records.
2. Transfer the backup directory to a private path accessible to the destination API host. Leave the destination API stopped, configure it for the new empty database and run `npm run restore -- --backup /path/to/backup-directory` from `backend`. Local uploads are copied to the destination `DATA_DIR`. If the destination uses the same S3 bucket as the source, keep that bucket configured and add `--reuse-s3-uploads`. Restore verifies those objects are present. To move to a different bucket, copy the objects with the same keys before restoring.
3. Start the destination API. Request `GET /api/health` on the API domain and check for `ok: true` and `storage: "mysql"`. Check sign-in and an existing post or order. Users sign in again after the move.

Save the original database and media configuration until the new API is confirmed. If you need to switch back after the new database has accepted writes, first account for those new records.
