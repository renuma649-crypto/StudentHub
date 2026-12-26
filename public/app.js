async function register() {
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const response = await fetch('/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password })
    });
    const result = await response.json();
    alert(result.message);
    if (response.ok) {
        window.location.href = 'index.html';
    }
}
async function login() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const response = await fetch('/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
    });
    const result = await response.json();
    console.log('Login response:',result);
    alert(result.message);
    if (response.ok) {
        window.location.href = 'dashboard.html';
    } 
}
async function logout() {
    const response = await fetch('/logout', {
        method: 'POST'
    });
    const result = await response.json();
    alert(result.message);
    if (response.ok) {
        window.location.href = 'index.html';
    }
}

async function addStudent() {
    const name = document.getElementById('studentName').value;
    const email = document.getElementById('studentEmail').value;
    const course = document.getElementById('studentCourse').value;
    const response = await fetch('/students', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, course })
    });
    const result = await response.json();
    alert(result.message);
    if (response.ok) {
        document.getElementById('studentName').value ='';
        document.getElementById('studentEmail').value ='';
        document.getElementById('studentCourse').value ='';
        loadStudents();
    }    
}
async function loadStudents() {
    const response = await fetch('/students');
    if (response.status === 401) {
        window.location.href = 'index.html';
        return;
    }
    const students = await response.json();
    const list = document.getElementById('studentList');
    list.innerHTML ='';
    students.forEach(student => {
        const row = document.createElement('tr');
        [student.name, student.email, student.course].forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.appendChild(cell);
        });
        const editCell = document.createElement('td');
        const editButton = document.createElement('button');
        editButton.textContent = 'Edit';
        editButton.onclick = () => editStudent(student);
        editCell.appendChild(editButton);
        row.appendChild(editCell);
        const deleteCell = document.createElement('td');
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Delete';
        deleteButton.onclick = () => deleteStudent(student.id);
        deleteCell.appendChild(deleteButton);
        row.appendChild(deleteCell);
        list.appendChild(row);

    });
}
if (document.getElementById('studentList'))
{
    loadStudents();
}
async function editStudent(student) {
    const name = prompt('Enter new name:', student.name);
    if (!name) return;
    const email = prompt('Enter new email:', student.email);
    if (!email) return;
    const course = prompt('Enter new course:', student.course);
    if (!course) return;
    const response = await fetch('/students/' + student.id, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, course })
    });
    const result = await response.json();
    alert(result.message);
    if (response.ok) {
        loadStudents();
    }
}
async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) {
        return;
    } 
    try {
    const response = await fetch(`/students/${id}`, {
        method: 'DELETE'
        });
    const result = await response.json();
    if (response.ok) {
        alert('Student deleted successfully');
        loadStudents();
        } else {
        alert(result.message);
        }
    } catch (error) {
    alert('Delete failed');
    console.log(error);
    }
}
