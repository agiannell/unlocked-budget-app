import { Routes, Route } from 'react-router';
import Hello from './welcomeComponents/Hello/Hello';
import IncomeIntro from './welcomeComponents/IncomeIntro/IncomeIntro';
import IncomeEntry from './welcomeComponents/IncomeEntry/IncomeEntry';
import IncomeInsight from './welcomeComponents/IncomeInsight/IncomeInsight';
import ExpensesIntro from './welcomeComponents/ExpensesIntro/ExpensesIntro';
import ExpensesHousing from './welcomeComponents/ExpensesHousing/ExpensesHousing';
import ExpensesTransportation from './welcomeComponents/ExpensesTransportation/ExpensesTransportation';
import ExpensesFood from './welcomeComponents/ExpensesFood/ExpensesFood';
import ExpensesLifestyle from './welcomeComponents/ExpensesLifestyle/ExpensesLifestyle';
import ExpensesInsight from './welcomeComponents/ExpensesInsight/ExpensesInsight';
import GivingIntro from './welcomeComponents/GivingIntro/GivingIntro';
import GivingEntry from './welcomeComponents/GivingEntry/GivingEntry';
import GivingInsight from './welcomeComponents/GivingInsight/GivingInsight';
import DebtIntro from './welcomeComponents/DebtIntro/DebtIntro';
import DebtEntry from './welcomeComponents/DebtEntry/DebtEntry';
import DebtInsight from './welcomeComponents/DebtInsight/DebtInsight';
import FinalInsight from './welcomeComponents/FinalInsight/FinalInsight';


export default (
    <Routes>
        <Route path='hello' element={ <Hello /> } />
        <Route path='income-intro' element={ <IncomeIntro /> } />
        <Route path='income-entry' element={ <IncomeEntry /> } />
        <Route path='income-insight' element={ <IncomeInsight /> } />
        <Route path='expenses-intro' element={ <ExpensesIntro /> } />
        <Route path='expenses-housing' element={ <ExpensesHousing /> } />
        <Route path='expenses-transportation' element={ <ExpensesTransportation /> } />
        <Route path='expenses-food' element={ <ExpensesFood /> } />
        <Route path='expenses-lifestyle' element={ <ExpensesLifestyle /> } />
        <Route path='expenses-insight' element={ <ExpensesInsight /> } />
        <Route path='giving-intro' element={ <GivingIntro /> } />
        <Route path='giving-entry' element={ <GivingEntry /> } />
        <Route path='giving-insight' element={ <GivingInsight /> } />
        <Route path='debt-intro' element={ <DebtIntro /> } />
        <Route path='debt-entry' element={ <DebtEntry /> } />
        <Route path='debt-insight' element={ <DebtInsight /> } />
        <Route path='final-insight' element={ <FinalInsight /> } />
    </Routes>
)
