import { pool } from "../../DB/index.js";

const createEventIntoDb = async (payload: any,user:any) => {
    const { title, description, category, date, location, total_seats, price } = payload;


    console.log(user)
    const available_seats = total_seats

    // const user=await pool.query(`
    //     SELECT * FROM users WHERE id=$1
    //     `,[])
    const result = await pool.query(`
        INSERT INTO events(title,description,category,date,location,total_seats,available_seats,price,organizer_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
        `, [title, description, category, date, location, total_seats, available_seats, price,user.id ])


    return result

}


const getAllEventFromDb=async()=>{
    const result=await pool.query(`
        SELECT * FROM events 
        `)

        return result;
}



const getSingleEvent=async(id:any)=>{
    const result=await pool.query(`
        
        SELECT * FROM events WHERE id=$1
        `,[id])


        return result;
}


const updateEvent=async(payload:any,id:any)=>{

    const {title,description,category,date,location,total_seats,available_seats,price}=payload;

    const result=await pool.query(`
        UPDATE events SET 
        title= COALESCE ($1,title),
        description=COALESCE($2,description),
        category=COALESCE($3,category),
        date=COALESCE($4,date),
        location=COALESCE($5,location),
        total_seats=COALESCE($6,total_seats),
        available_seats=COALESCE($7,available_seats),
        price=COALESCE($8,price)

        WHERE id=$9    
        RETURNING *
        `,[title??null,description??null,category??null,date??null,location??null,total_seats??null,available_seats??null,price??null,id])

        return result;
}


const deleteEvent=async(id:any)=>{
    const result=await pool.query(`
        DELETE FROM events WHERE id=$1
        `,[id])

        return result
}

export const eventService = {
    createEventIntoDb,
    getAllEventFromDb,
    getSingleEvent,
    updateEvent,
    deleteEvent
}