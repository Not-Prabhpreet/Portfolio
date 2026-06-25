import "./pages.css";

export default function Contact() {
  return (
    <section className="page contact">
      <p className="page__kicker">Contact</p>
      <h1 className="page__title">Let's connect</h1>
      <a className="contact__email" href="mailto:prabh@trophi.ai">
        prabh@trophi.ai
      </a>
      <div className="contact__socials">
        <a href="https://github.com/Not-Prabhpreet" target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a
          href="https://www.linkedin.com/in/prabh-preet-singh-520274264/"
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn
        </a>
        <a
          href="https://www.instagram.com/monkeycatluna/"
          target="_blank"
          rel="noreferrer"
        >
          Instagram
        </a>
        <a
          href="https://drive.google.com/file/d/1CjOV-KLQRYJlS1lPkH8PppPckdEzjv5x/view"
          target="_blank"
          rel="noreferrer"
        >
          Résumé
        </a>
      </div>
      <p className="page__placeholder">
        [placeholder — to get the bright "driving" treatment + box-expand reveal]
      </p>
    </section>
  );
}
