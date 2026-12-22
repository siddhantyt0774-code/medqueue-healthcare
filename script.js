const API = "http://localhost:3000/api";


// =========================
// MODALS
// =========================

function openPatient() {
    document.getElementById("patientModal").classList.add("show");
    document.getElementById("patientResult").classList.add("hidden");
}

function openClinic() {
    document.getElementById("clinicModal").classList.add("show");
    renderDashboard();
}

function closeModals() {
    document.getElementById("patientModal").classList.remove("show");
    document.getElementById("clinicModal").classList.remove("show");
}


window.addEventListener("click", function (event) {

    if (event.target.classList.contains("modal")) {
        closeModals();
    }

});


// =========================
// PATIENT — JOIN QUEUE
// =========================

async function joinQueue() {

    const doctor =
        document.getElementById("patientDoctor").value;

    const nameInput =
        document.getElementById("patientName");

    const name =
        nameInput.value.trim() || "Patient";


    try {

        const response = await fetch(`${API}/patients`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                doctor: doctor
            })

        });


        const data = await response.json();


        if (!response.ok) {

            alert(data.error || "Something went wrong");

            return;
        }


        // Get current queue
        const queueResponse =
            await fetch(`${API}/patients?doctor=${encodeURIComponent(doctor)}`);

        const queue =
            await queueResponse.json();


        const patientsAhead =
            queue.filter(patient =>
                patient.status === "waiting" &&
                patient.token < data.token
            ).length;


        const waitTime =
            patientsAhead * 5;


        const result =
            document.getElementById("patientResult");


        result.innerHTML = `

            <div>Your token</div>

            <div class="token">
                ${data.token}
            </div>

            <p>
                ${data.doctor}
            </p>

            <p>
                ${patientsAhead} patient(s) ahead
            </p>

            <p>
                Estimated wait:
                <strong>${waitTime} min</strong>
            </p>

        `;


        result.classList.remove("hidden");


        document.getElementById("previewNext")
            .textContent = data.token;


        document.getElementById("previewWait")
            .textContent = waitTime + " min";


        nameInput.value = "";


    } catch (error) {

        console.error(error);

        alert(
            "Backend se connection nahi ho pa raha. Check karo ki server.js running hai."
        );

    }

}


// =========================
// CLINIC DASHBOARD
// =========================

async function renderDashboard() {

    const doctor =
        document.getElementById("clinicDoctor").value;


    try {

        const response =
            await fetch(
                `${API}/patients?doctor=${encodeURIComponent(doctor)}`
            );


        const queue =
            await response.json();


        const waiting =
            queue.filter(
                patient => patient.status === "waiting"
            );


        const completed =
            queue.filter(
                patient => patient.status === "completed"
            );


        // Current patient = first waiting patient
        const current =
            waiting.length > 0
                ? waiting[0]
                : null;


        document.getElementById("currentToken")
            .textContent =
            current
                ? current.token
                : "—";


        document.getElementById("waitingCount")
            .textContent =
            waiting.length;


        document.getElementById("completedCount")
            .textContent =
            completed.length;


        const container =
            document.getElementById("dashboardQueue");


        container.innerHTML = "";


        if (queue.length === 0) {

            container.innerHTML = `
                <div class="queue-item">
                    <span>No patients in queue.</span>
                </div>
            `;

            return;
        }


        queue.forEach(patient => {

            const item =
                document.createElement("div");


            item.className =
                "queue-item";


            let statusText =
                patient.status.toUpperCase();


            let statusClass =
                patient.status;


            if (
                current &&
                patient.id === current.id
            ) {

                statusText = "CURRENT";
                statusClass = "current";

            }


            item.innerHTML = `

                <div class="queue-left">

                    <div class="token-number">
                        #${patient.token}
                    </div>

                    <div class="patient-info">

                        <strong>
                            ${escapeHTML(patient.name)}
                        </strong>

                        <small>
                            ${patient.doctor}
                        </small>

                    </div>

                </div>

                <div class="status ${statusClass}">
                    ${statusText}
                </div>

            `;


            container.appendChild(item);

        });


        // Update hero preview

        if (current) {

            document.getElementById("previewCurrent")
                .textContent =
                current.token;

        }


    } catch (error) {

        console.error(error);

        document.getElementById("dashboardQueue")
            .innerHTML = `
                <div class="queue-item">
                    <span>
                        Backend connection failed.
                    </span>
                </div>
            `;

    }

}


// =========================
// CALL NEXT
// =========================

async function callNext() {

    const doctor =
        document.getElementById("clinicDoctor").value;


    try {

        const response =
            await fetch(`${API}/call-next`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    doctor: doctor
                })

            });


        const data =
            await response.json();


        if (!data.success) {

            alert("No waiting patients.");

            return;
        }


        await renderDashboard();


        if (data.next) {

            document.getElementById("previewCurrent")
                .textContent =
                data.next.token;

        }


    } catch (error) {

        console.error(error);

        alert(
            "Backend se connection nahi ho pa raha."
        );

    }

}


// =========================
// SECURITY HELPER
// =========================

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


// =========================
// INITIAL LOAD
// =========================

async function initialize() {

    try {

        const doctor = "Dr. Mehta";

        const response =
            await fetch(
                `${API}/patients?doctor=${encodeURIComponent(doctor)}`
            );


        const queue =
            await response.json();


        const waiting =
            queue.filter(
                patient => patient.status === "waiting"
            );


        if (waiting.length > 0) {

            document.getElementById("previewCurrent")
                .textContent =
                waiting[0].token;


            document.getElementById("previewNext")
                .textContent =
                waiting[0].token;


            document.getElementById("previewWait")
                .textContent =
                "0 min";

        }


    } catch (error) {

        console.log(
            "Backend not available yet."
        );

    }

}


initialize();
// =========================
// LIVE HOME QUEUE PREVIEW
// =========================

async function updateHomeQueue() {

    try {

        const doctor = "Dr. Mehta";

        const response = await fetch(
            `${API}/patients?doctor=${encodeURIComponent(doctor)}`
        );

        const queue = await response.json();

        const waiting = queue.filter(
            patient => patient.status === "waiting"
        );

        const current = waiting[0] || null;

        // Now serving
        const currentElement =
            document.getElementById("previewCurrent");

        if (currentElement) {
            currentElement.textContent =
                current ? current.token : "—";
        }

        // Next token
        const nextElement =
            document.getElementById("previewNext");

        if (nextElement) {
            nextElement.textContent =
                current ? current.token : "—";
        }

        // Estimated waiting time
        const waitElement =
            document.getElementById("previewWait");

        if (waitElement) {

            const waitTime =
                waiting.length > 0
                    ? Math.max(0, (waiting.length - 1) * 5)
                    : 0;

            waitElement.textContent =
                waitTime + " min";
        }

    } catch (error) {

        console.log(
            "Unable to update live queue."
        );

    }
}


// Update every 5 seconds
updateHomeQueue();

setInterval(updateHomeQueue, 5000);