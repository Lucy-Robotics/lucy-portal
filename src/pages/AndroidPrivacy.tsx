import "../styles/legal.css";

const AndroidPrivacy = () => {
  return (
    <div className="legal-page">
      <header className="page-header">
        <h1 className="page-title">
          <span className="page-title__accent" aria-hidden="true">&gt;</span> Privacy policy of Lucy for Android
        </h1>
        <p className="page-subtitle legal-page__subtitle">
          For the Lucy app on Google Play (com.lucyrobotics.lucy), by Lucy Robotics. Last updated on 2 January 2027.
        </p>
      </header>

      <section className="legal-section" aria-labelledby="privacy-collected">
        <h2 id="privacy-collected">1. What we collect</h2>
        <div className="chamfer legal-card">
          <p>
            <strong>Nothing.</strong> The app sends no data to Lucy Robotics or to anyone else. It has no account, no
            advertising, no analytics and no crash reporting. The control panel, the robot software and the simulation
            all run on your phone.
          </p>
        </div>
      </section>

      <section className="legal-section" aria-labelledby="privacy-phone">
        <h2 id="privacy-phone">2. What stays on your phone</h2>
        <div className="chamfer legal-card">
          <ul>
            <li>The calibrations, robot configurations and poses you save, and the settings of the control panel.</li>
            <li>Technical logs of the robot software, of a limited size, to find the cause of a problem.</li>
          </ul>
          <p>
            They are in the private storage of the app, which other apps cannot read, and Android does not copy them to
            your Google account. To delete them, uninstall the app or clear its storage in the Android settings.
          </p>
        </div>
      </section>

      <section className="legal-section" aria-labelledby="privacy-access">
        <h2 id="privacy-access">3. What the app can reach</h2>
        <div className="chamfer legal-card">
          <ul>
            <li>
              <strong>The robot arm</strong>, by USB, once you allow it. The app reads the position, voltage and
              temperature of its motors and sends them movements.
            </li>
            <li>
              <strong>Your local network</strong>, only if you open the control panel to it in the settings. By default
              the panel answers on the phone alone. Once it is open there is no password: anyone on that network can
              see the panel and move the robot. Use a network you trust.
            </li>
            <li>
              <strong>A web address you type yourself</strong>, when you load a colour theme from it. That website then
              sees the IP address of your phone.
            </li>
          </ul>
          <p>
            The app asks to show notifications so that you can stop the arm while the app is in the background. It uses
            neither the camera, the microphone, your location nor your contacts.
          </p>
        </div>
      </section>

      <section className="legal-section" aria-labelledby="privacy-google">
        <h2 id="privacy-google">4. Google Play</h2>
        <div className="chamfer legal-card">
          <p>
            Google processes data of its own when Google Play installs and updates the app, and can show us anonymous
            installation and stability figures. See{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Google’s privacy policy
            </a>
            .
          </p>
        </div>
      </section>

      <section className="legal-section" aria-labelledby="privacy-children">
        <h2 id="privacy-children">5. Children</h2>
        <div className="chamfer legal-card">
          <p>The app can control a machine that may injure. It is not meant for children.</p>
        </div>
      </section>

      <section className="legal-section" aria-labelledby="privacy-contact">
        <h2 id="privacy-contact">6. Changes and questions</h2>
        <div className="chamfer legal-card">
          <p>
            We publish every change to this policy on this page. For any question, write to{" "}
            <a href="mailto:contact@lucy-robotics.com">contact@lucy-robotics.com</a>.
          </p>
        </div>
      </section>
    </div>
  );
};

export default AndroidPrivacy;
