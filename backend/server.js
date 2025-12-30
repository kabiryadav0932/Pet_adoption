const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: 'localhost',
  user: 'petadmin',
  password: 'petpass123',
  database: 'pet_adoption'
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
    return;
  }
  console.log('✅ Connected to MySQL database!');
});

app.get('/api/pets', (req, res) => {
  const query = `
    SELECT 
      p.pet_id, p.species, p.gender, p.health_status, p.adoption_status, p.age,
      b.name AS breed_name,
      s.shelter_id, s.name AS shelter_name, s.location AS shelter_location
    FROM Pets p
    LEFT JOIN Breed b ON p.breed_id = b.breed_id
    LEFT JOIN Shelter s ON p.shelter_id = s.shelter_id
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.get('/api/shelters', (req, res) => {
  const query = 'SELECT * FROM Shelter';
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.get('/api/breeds', (req, res) => {
  const query = 'SELECT * FROM Breed';
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.get('/api/adoptions', (req, res) => {
  const query = `
    SELECT 
      a.adoption_id, a.adoption_date, a.comments,
      ad.name AS adopter_name,
      p.species, p.pet_id,
      st.name AS staff_name
    FROM Adoption a
    JOIN Adopters ad ON a.adopter_id = ad.adopter_id
    JOIN Pets p ON a.pet_id = p.pet_id
    LEFT JOIN Staff st ON a.staff_id = st.staff_id
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.put('/api/pets/:id/adopt', (req, res) => {
  const petId = req.params.id;
  const query = 'UPDATE Pets SET adoption_status = ? WHERE pet_id = ?';
  
  db.query(query, ['Adopted', petId], (err, result) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Pet adopted successfully!', petId });
  });
});

app.get('/api/stats', (req, res) => {
  const query = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN adoption_status = 'Available' THEN 1 ELSE 0 END) as available,
      SUM(CASE WHEN adoption_status = 'Adopted' THEN 1 ELSE 0 END) as adopted,
      SUM(CASE WHEN adoption_status = 'Pending' THEN 1 ELSE 0 END) as pending
    FROM Pets
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results[0]);
  });
});

app.get('/api/adopters', (req, res) => {
  const query = 'SELECT * FROM Adopters';
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.get('/api/staff', (req, res) => {
  const query = 'SELECT * FROM Staff';
  
  db.query(query, (err, results) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(results);
  });
});

app.post('/api/login', (req, res) => {
  const { username, password, userType } = req.body;
  
  if (userType === 'staff') {
    const query = 'SELECT * FROM Staff WHERE name = ? AND contact = ?';
    db.query(query, [username, password], (err, results) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (results.length > 0) {
        res.json({ success: true, user: results[0], role: 'staff' });
      } else {
        res.json({ success: false, message: 'Invalid credentials' });
      }
    });
  } else if (userType === 'adopter') {
    const query = 'SELECT * FROM Adopters WHERE name = ? AND contact = ?';
    db.query(query, [username, password], (err, results) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (results.length > 0) {
        res.json({ success: true, user: results[0], role: 'adopter' });
      } else {
        res.json({ success: false, message: 'Invalid credentials' });
      }
    });
  } else {
    res.json({ success: false, message: 'Invalid user type' });
  }
});

app.post('/api/adopt-pet', (req, res) => {
  const { pet_id, adopter_name, contact, address, identification, identification_no, staff_id } = req.body;
  const adoption_date = new Date().toISOString().split('T')[0];
  
  db.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to start transaction' });
    }

    const checkAdopterQuery = 'SELECT adopter_id FROM Adopters WHERE identification_no = ?';
    
    db.query(checkAdopterQuery, [identification_no], (err, results) => {
      if (err) {
        return db.rollback(() => {
          res.status(500).json({ error: err.message });
        });
      }
      
      let adopter_id;
      
      if (results.length > 0) {
        adopter_id = results[0].adopter_id;
        completeAdoption();
      } else {
        const insertAdopterQuery = `
          INSERT INTO Adopters (name, contact, address, identification, identification_no)
          VALUES (?, ?, ?, ?, ?)
        `;
        
        db.query(insertAdopterQuery, [adopter_name, contact, address, identification, identification_no], (err, result) => {
          if (err) {
            return db.rollback(() => {
              res.status(500).json({ error: 'Failed to create adopter: ' + err.message });
            });
          }
          adopter_id = result.insertId;
          completeAdoption();
        });
      }
      
      function completeAdoption() {
        const insertAdoptionQuery = `
          INSERT INTO Adoption (pet_id, adopter_id, adoption_date, staff_id, comments)
          VALUES (?, ?, ?, ?, ?)
        `;
        
        db.query(insertAdoptionQuery, [pet_id, adopter_id, adoption_date, staff_id, 'Adoption processed successfully'], (err, result) => {
          if (err) {
            return db.rollback(() => {
              res.status(500).json({ error: 'Failed to create adoption record: ' + err.message });
            });
          }
          
          const adoption_id = result.insertId;
          const updatePetQuery = 'UPDATE Pets SET adoption_status = ? WHERE pet_id = ?';
          
          db.query(updatePetQuery, ['Adopted', pet_id], (err) => {
            if (err) {
              return db.rollback(() => {
                res.status(500).json({ error: 'Failed to update pet status: ' + err.message });
              });
            }
            
            db.commit((err) => {
              if (err) {
                return db.rollback(() => {
                  res.status(500).json({ error: 'Failed to commit transaction: ' + err.message });
                });
              }
              
              res.json({ 
                success: true, 
                message: '🎉 Pet adopted successfully!',
                adoption_id: adoption_id,
                adopter_id: adopter_id
              });
            });
          });
        });
      }
    });
  });
});


app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
});