import React from "react";

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-mask" role="presentation" onClick={onClose}>
      <div className="modal-card panel" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="ghost-btn" onClick={onClose}>
            关闭
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
