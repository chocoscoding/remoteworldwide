import styles from "./OpeningsFlame.module.css";

export default function OpeningsFlame() {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 26" className={styles.flame}>
      <path
        className={styles.outer}
        fill="#ff5325"
        d="M12 25C5 25 1 19 3.8 12.7Q6 8 5.2 6.5Q8.5 8.2 8.5 11C12 7 13 4 11.5 1C16 3.2 19.5 8.5 18.3 13Q20 12.5 20.7 10C24 17 20 25 12 25Z"
      />
      <path className={styles.middle} fill="#ff9820" d="M12 25C6 25 3.5 20 6.1 14L8.3 17C8 12 15.5 10 14 6C19.5 12 15 14 18.7 15.3C20.6 20 17.1 25 12 25Z" />
      <path className={styles.inner} fill="#ffe366" d="M12 25C6.6 25 7.5 18 12.9 14C12.5 17.4 16.4 18 16 21.7Q15.6 25 12 25Z" />
      <circle className={styles.spark} cx="6" cy="10" r="1.35" fill="#ff7b1c" />
      <circle className={styles.spark} cx="19" cy="11" r="1" fill="#ffae24" />
    </svg>
  );
}
