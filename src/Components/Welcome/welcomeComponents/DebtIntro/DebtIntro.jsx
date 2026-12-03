import { Link, useNavigate } from 'react-router';
import './DebtIntro.css'

const DebtIntro = () => {
    const navigate = useNavigate();

    return (
        <section className='intro'>
            <section className='intro-content'>
                <h1>Debt</h1>
                <p>Debt is the largest roadblock to truly unlocking your future. Let's get your debt paid off! Start by listing every debt in your budget.</p>
                <Link to='/welcome/debt-entry'><button className='continue'>Continue</button></Link>
                <div className='go-back' onClick={ () => navigate(-1) }>&#60; Back</div>
            </section>
        </section>
    )
}

export default DebtIntro;