import { Link } from 'react-router';

import { DbIcon } from '../../components/layout/icons';
import type { Me } from '../../types';
import { rise } from './rise';

export function QrCard({ me, index }: { me: Me; index: number }) {
  return (
    <section className="dh-card dh-c5 dh-qr-card dh-rise" style={rise(index)} aria-labelledby="dh-t-qr">
      <div className="dh-card-h">
        <h2 id="dh-t-qr">Mon QR code</h2>
        <Link className="dh-lnk" to="/app/qrcode">Gérer<DbIcon name="arrow" /></Link>
      </div>
      <div className={`dh-qr-stage${me.email_verified ? '' : ' is-locked'}`}>
        <div className="dh-qr-frame">
          <i className="dh-corner tl" /><i className="dh-corner tr" /><i className="dh-corner bl" /><i className="dh-corner br" />
          {me.email_verified
            ? <img src={me.urls.qr_image} alt="QR code de mon profil" width={180} height={180} />
            : <span className="dh-qr-lock"><DbIcon name="lock" /></span>}
        </div>
      </div>
      {me.email_verified ? (
        <>
          <p className="dh-qr-txt"><b>Prêt à être scanné.</b>Imprimez-le sur votre badge ou votre CV papier.</p>
          <div className="dh-qr-btns">
            <a className="dh-btn dh-btn-primary" href={me.urls.qr_png} download><DbIcon name="down" />PNG</a>
            <a className="dh-btn dh-btn-secondary" href={me.urls.qr_svg} download><DbIcon name="down" />SVG</a>
          </div>
        </>
      ) : (
        <p className="dh-qr-txt"><b>QR code verrouillé.</b>Il s'active dès que votre adresse email est confirmée.</p>
      )}
    </section>
  );
}
