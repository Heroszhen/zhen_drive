import React, { useState } from 'react';
import useDriveStore from '../../stores/driveStore.js';
import moment from 'moment';
import { getExtensionIcon, getDropDownMenuPosition } from '../../services/data.js';
import { convertS3Size } from '../../services/util.js';

import MenuActions from '../MenuActions/MenuActions.jsx';
import './DriveList.scss';

const DriveList = (props) => {
  const { drive, setDriveIndex, driveIndex } = useDriveStore();
  const [movedElm, setMovedElm] = useState(null);
  const [targetElm, setTargetElm] = useState(null);
  const [canDrag, setCanDrag] = useState(false);

  const handleDragStart = (e) => {
    props.setActivatedDraggableField(false);
    e.stopPropagation();

    setMovedElm(e.target);
  };

  const handleDragEnd = () => {
    props.setActivatedDraggableField(true);
    setMovedElm(null);
    targetElm?.classList.remove('drag-enter');
    setTargetElm(null);
  };

  const handleDragEnter = (e) => {
    if (props.activatedDraggableField) return;
    e.preventDefault();

    const newTargetElm = e.target.closest('.drive-elm');
    if (!newTargetElm.classList.contains('drive-folder')) {
      targetElm?.classList.remove('drag-enter');
      setTargetElm(null);
      return;
    }

    if (newTargetElm === targetElm) return;
    newTargetElm.classList.add('drag-enter');
    targetElm?.classList.remove('drag-enter');
    setTargetElm(newTargetElm);
  };

  const handleDrop = async (e) => {
    if (props.activatedDraggableField) return;
    e.preventDefault();
    e.stopPropagation();

    const finalTargetElm = e.target.closest('.drive-elm');
    if (!finalTargetElm.classList.contains('drive-folder') || !targetElm || !movedElm || movedElm === finalTargetElm) {
      return;
    }

    await props.moveElmInFolder(movedElm.dataset.key, finalTargetElm.dataset.key);
  };

  return (
    <>
      <section id="drive-list" className="list-files min-h-[600px]">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Nom</th>
              <th scope="col">Taille</th>
              <th scope="col">Modifié</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody onMouseLeave={() => setCanDrag(false)}>
            {drive
              .map((elm, index) => {
                if (!elm.name.toLowerCase().includes(props.keywords.toLowerCase())) return null;
                return (
                  <tr
                    key={index}
                    className={`drive-elm${driveIndex === index ? ' active' : ''}${elm.fullName.endsWith('/') ? ' drive-folder' : ''}`}
                    onClick={() => setDriveIndex(index)}
                    onDoubleClick={() => setCanDrag(true)}
                    data-key={index}
                    draggable={canDrag}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragEnter={handleDragEnter}
                    onDrop={handleDrop}>
                    <th scope="row">
                      <div className="d-flex align-items-center wrap-filename">
                        <span className="me-2 text-[23px]">{getExtensionIcon(elm)}</span>
                        <div className="w-[calc(100%-25px)] ww-break-word">
                          <span
                            className="cursor-pointer"
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              props.openDriveElement(index);
                            }}>
                            {elm.name}
                          </span>
                        </div>
                      </div>
                    </th>
                    <td>
                      {elm.fullName.endsWith('/')
                        ? '-'
                        : (() => {
                          const { size, unit } = convertS3Size(elm.size);
                          return size + ' ' + unit;
                        })()}
                    </td>
                    <td>{moment(elm.updated).format('DD/MM/YYYY')}</td>
                    <td>
                      <div className="dropdown">
                        <div data-bs-toggle="dropdown" aria-expanded="false">
                          <i className="bi bi-three-dots"></i>
                        </div>
                        <div
                          className="dropdown-menu p-1"
                          style={getDropDownMenuPosition()}
                          onClick={(e) => e.stopPropagation()}>
                          {driveIndex === index && <MenuActions />}
                        </div>
                      </div>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </section>
    </>
  );
};
export default DriveList;
