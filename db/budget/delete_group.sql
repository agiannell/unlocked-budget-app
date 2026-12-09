update transactions
set cat_id = null
where cat_id in (
    select cat_id from categories
    where group_id = $1
);

delete from categories
where group_id = $1;

delete from groups
where group_id = $1;
