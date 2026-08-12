import styles from "./page.module.css";
import { checkBackendStatus } from "@/lib/backendStatus";

export default async function Home() {
  const status = await checkBackendStatus();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1>SubSearch</h1>
        <p>Reddit semantic search.</p>
        <p>
          Backend:{" "}
          <span className={status.backend === "up" ? styles.up : styles.down}>
            {status.backend.toUpperCase()}
          </span>
        </p>
      </main>
      <footer className={styles.footer}>Powered by SubSearch</footer>
    </div>
  );
}
