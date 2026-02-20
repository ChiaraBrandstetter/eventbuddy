import { RootModel } from "./model/RootModel.js";
import { AppController } from "./AppController.js";

import "./view/event-list.js";
import "./view/event-detail.js";
import "./view/tag-sidebar.js";
import "./view/event-modal.js";
import "./view/participant-modal.js";

const model = new RootModel();

const eventList = document.querySelector("event-list");
const eventDetail = document.querySelector("event-detail");
const tagSidebar = document.querySelector("tag-sidebar");
const eventModal = document.querySelector("event-modal");
const participantModal = document.querySelector("participant-modal");

eventList?.setModel(model);
eventDetail?.setModel(model);
tagSidebar?.setModel(model);
eventModal?.setModel(model);
participantModal?.setModel(model);

const controller = new AppController(model, { eventModal, participantModal });
controller.init();

model.init().catch(console.error);
